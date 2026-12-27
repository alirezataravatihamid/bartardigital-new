<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\AppVersion;
use Illuminate\Database\Seeder;

final class AppVersionSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['storefront', 'admin', 'seller'] as $appName) {
            foreach (['web', 'android', 'ios'] as $platform) {
                AppVersion::query()->updateOrCreate(
                    [
                        'app_name' => $appName,
                        'platform' => $platform,
                    ],
                    [
                        'latest_version' => (string) config('app.version', '2.1.0'),
                        'minimum_version' => (string) config('app.version', '2.1.0'),
                        'force_update' => false,
                        'maintenance' => false,
                        'store_url' => null,
                        'message' => null,
                        'metadata' => null,
                    ],
                );
            }
        }
    }
}
