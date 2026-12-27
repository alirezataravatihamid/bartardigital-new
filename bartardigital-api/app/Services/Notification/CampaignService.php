<?php

declare(strict_types=1);

namespace App\Services\Notification;

use App\Jobs\DeliverNotificationCampaign;
use App\Models\NotificationCampaign;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\ConnectionInterface;

final readonly class CampaignService
{
    public function __construct(private ConnectionInterface $database) {}

    /**
     * @return LengthAwarePaginator<NotificationCampaign>
     */
    public function paginate(): LengthAwarePaginator
    {
        return NotificationCampaign::query()
            ->withCount('deliveries')
            ->latest()
            ->paginate(30);
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(User $creator, array $data): NotificationCampaign
    {
        return NotificationCampaign::query()->create([
            ...$data,
            'created_by' => $creator->id,
            'status' => isset($data['scheduled_at']) ? 'scheduled' : 'draft',
        ]);
    }

    public function dispatch(NotificationCampaign $campaign): NotificationCampaign
    {
        return $this->database->transaction(function () use ($campaign): NotificationCampaign {
            $campaign->update(['status' => 'queuing']);

            $this->audienceQuery($campaign)
                ->select('users.id')
                ->chunkById(500, function ($users) use ($campaign): void {
                    foreach ($users as $user) {
                        DeliverNotificationCampaign::dispatch(
                            campaignId: $campaign->id,
                            userId: $user->id,
                        );
                    }
                });

            $campaign->update(['status' => 'queued']);

            return $campaign->fresh();
        });
    }

    private function audienceQuery(NotificationCampaign $campaign): \Illuminate\Database\Eloquent\Builder
    {
        $query = User::query()->where('is_active', true);
        $filters = $campaign->audience_filter ?? [];

        if ($campaign->audience_type === 'users' && !empty($filters['user_ids'])) {
            $query->whereIn('id', $filters['user_ids']);
        }

        if ($campaign->audience_type === 'role' && !empty($filters['role'])) {
            $query->whereHas(
                'roles',
                fn ($roleQuery) => $roleQuery->where('slug', $filters['role']),
            );
        }

        return $query;
    }
}
