<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\DeviceToken;
use App\Models\NotificationCampaign;
use App\Models\NotificationDelivery;
use App\Models\NotificationPreference;
use App\Models\User;
use App\Notifications\CampaignNotification;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

final class DeliverNotificationCampaign implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 3;

    /** @var list<int> */
    public array $backoff = [10, 60, 300];

    public function __construct(
        public readonly string $campaignId,
        public readonly string $userId,
    ) {
        $this->onQueue('notifications');
    }

    public function handle(): void
    {
        $campaign = NotificationCampaign::query()->find($this->campaignId);
        $user = User::query()->find($this->userId);

        if ($campaign === null || $user === null || ! $user->is_active) {
            return;
        }

        $preference = NotificationPreference::query()
            ->where('user_id', $user->id)
            ->where('topic', $campaign->topic)
            ->first();

        $channels = $campaign->channels ?? [];

        if (
            in_array('database', $channels, true)
            && ($preference?->database_enabled ?? true)
        ) {
            $this->deliverDatabaseNotification($campaign, $user);
        }

        if (
            in_array('push', $channels, true)
            && ($preference?->push_enabled ?? true)
        ) {
            $this->queuePushNotifications($campaign, $user);
        }
    }

    private function deliverDatabaseNotification(
        NotificationCampaign $campaign,
        User $user,
    ): void {
        $user->notify(new CampaignNotification($campaign));

        NotificationDelivery::query()->updateOrCreate(
            [
                'campaign_id' => $campaign->id,
                'user_id' => $user->id,
                'channel' => 'database',
            ],
            [
                'status' => 'sent',
                'sent_at' => now(),
                'error' => null,
            ],
        );
    }

    private function queuePushNotifications(
        NotificationCampaign $campaign,
        User $user,
    ): void {
        $devices = DeviceToken::query()
            ->where('user_id', $user->id)
            ->whereNull('revoked_at')
            ->get();

        $delivery = NotificationDelivery::query()->updateOrCreate(
            [
                'campaign_id' => $campaign->id,
                'user_id' => $user->id,
                'channel' => 'push',
            ],
            [
                'status' => $devices->isEmpty() ? 'skipped' : 'queued',
                'sent_at' => $devices->isEmpty() ? now() : null,
                'error' => $devices->isEmpty() ? 'No active device token.' : null,
            ],
        );

        foreach ($devices as $device) {
            SendPushNotification::dispatch(
                deviceTokenId: $device->id,
                title: $campaign->title,
                body: $campaign->body,
                data: $campaign->data ?? [],
                deliveryId: $delivery->id,
            );
        }
    }
}
