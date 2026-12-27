<?php

declare(strict_types=1);

namespace App\Services\Notification;

use App\Jobs\SendPushNotification;
use App\Models\DeviceToken;
use App\Models\User;
use App\Notifications\SystemNotification;
use Illuminate\Support\Collection;

final class NotificationDispatcher
{
    /** @param array<string, mixed> $data */
    public function user(User $user, string $topic, string $title, string $body, array $data = [], bool $push = true): void
    {
        $user->notify(new SystemNotification($topic, $title, $body, $data));

        if (! $push) {
            return;
        }

        DeviceToken::query()
            ->where('user_id', $user->id)
            ->whereNull('revoked_at')
            ->get(['id'])
            ->each(fn (DeviceToken $device) => SendPushNotification::dispatch(
                deviceTokenId: $device->id,
                title: $title,
                body: $body,
                data: $this->pushData($topic, $data),
            ));
    }

    /** @param array<string, mixed> $data */
    public function admins(string $topic, string $title, string $body, array $data = [], bool $push = true): void
    {
        $this->adminUsers()->each(fn (User $admin) => $this->user($admin, $topic, $title, $body, $data, $push));
    }

    /** @return Collection<int, User> */
    private function adminUsers(): Collection
    {
        return User::query()
            ->where('is_active', true)
            ->whereHas('roles', fn ($query) => $query->whereIn('slug', ['super-admin', 'admin', 'manager']))
            ->get();
    }

    /** @param array<string, mixed> $data @return array<string, scalar|null> */
    private function pushData(string $topic, array $data): array
    {
        return [
            'topic' => $topic,
            'action_url' => is_scalar($data['action_url'] ?? null) ? $data['action_url'] : null,
            'entity_type' => is_scalar($data['entity_type'] ?? null) ? $data['entity_type'] : null,
            'entity_id' => is_scalar($data['entity_id'] ?? null) ? $data['entity_id'] : null,
            'severity' => is_scalar($data['severity'] ?? null) ? $data['severity'] : 'info',
        ];
    }
}
