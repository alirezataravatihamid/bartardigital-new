<?php

declare(strict_types=1);

namespace App\Actions\Notification;

use App\Models\DeviceToken;
use App\Models\User;

final class RegisterDeviceToken
{
    public function execute(User $user, array $data): DeviceToken
    {
        $hash = hash('sha256', $data['token']);
        return DeviceToken::query()->updateOrCreate(['token_hash' => $hash],['user_id' => $user->id, 'platform' => $data['platform'],
            'app_name' => $data['app_name'], 'token' => $data['token'], 'device_name' => $data['device_name'] ?? null,
            'last_seen_at' => now(), 'revoked_at' => null]);
    }

    public function revoke(User $user, string $hash): void
    {
        DeviceToken::query()->where('user_id', $user->id)->where('token_hash', $hash)->update(['revoked_at' => now()]);
    }
}
