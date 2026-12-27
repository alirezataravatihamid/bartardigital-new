<?php

declare(strict_types=1);

namespace App\Services\Notification;

use App\Models\NotificationPreference;
use App\Models\User;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Support\Collection;

final readonly class PreferenceService
{
    public function __construct(private ConnectionInterface $database) {}

    /** @return Collection<int, NotificationPreference> */
    public function all(User $user): Collection
    {
        return NotificationPreference::query()
            ->where('user_id', $user->id)
            ->orderBy('topic')
            ->get();
    }

    /**
     * @param list<array<string, mixed>> $items
     * @return Collection<int, NotificationPreference>
     */
    public function update(User $user, array $items): Collection
    {
        $this->database->transaction(function () use ($user, $items): void {
            foreach ($items as $item) {
                NotificationPreference::query()->updateOrCreate(
                    [
                        'user_id' => $user->id,
                        'topic' => $item['topic'],
                    ],
                    $item,
                );
            }
        });

        return $this->all($user);
    }
}
