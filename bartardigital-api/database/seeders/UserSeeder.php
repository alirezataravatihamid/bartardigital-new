<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

final class UserSeeder extends Seeder
{
    public function run(): void
    {
        $role = Role::query()
            ->where('slug', 'super-admin')
            ->firstOrFail();

        $email = trim((string) env('ADMIN_EMAIL', 'admin@bartardigital.local'));
        $password = (string) env('ADMIN_PASSWORD', 'ChangeThisPassword123!');
        $name = trim((string) env('ADMIN_NAME', 'مدیر سیستم'));
        $mobile = trim((string) env('ADMIN_MOBILE', '09120000001'));

        if (app()->environment('production') && ($email === '' || trim($password) === '')) {
            throw new RuntimeException('ADMIN_EMAIL and ADMIN_PASSWORD must be configured before production seeding.');
        }

        $user = User::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => $name !== '' ? $name : 'مدیر سیستم',
                'mobile' => $mobile !== '' ? $mobile : null,
                'password' => $password,
                'email_verified_at' => now(),
                'is_active' => true,
            ],
        );

        $user->roles()->syncWithoutDetaching([$role->id]);
    }
}
