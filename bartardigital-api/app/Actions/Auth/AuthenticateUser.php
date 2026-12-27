<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\User;
use App\Services\Auth\OtpService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

final class AuthenticateUser
{
    public function execute(string $identifier, string $password, string $deviceName): array
    {
        $identifier = OtpService::normalize($identifier);
        $users = User::query()->where('is_active', true);
        $user = str_contains($identifier, '@')
            ? $users->where('email', $identifier)->first()
            : $users->whereIn('mobile', [$identifier, ltrim($identifier, '0')])->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'identifier' => 'شناسه ورود یا رمز عبور صحیح نیست.',
            ]);
        }

        return $this->issueToken($user, $deviceName);
    }

    public function issueToken(User $user, string $deviceName): array
    {
        if (! $user->is_active) {
            throw ValidationException::withMessages([
                'identifier' => 'ورود به این حساب ممکن نیست.',
            ]);
        }

        return ['user' => $user, 'token' => $user->createToken($deviceName)->plainTextToken];
    }
}
