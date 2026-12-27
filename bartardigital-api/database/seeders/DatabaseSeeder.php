<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;

final class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            AccessControlSeeder::class,
            UserSeeder::class,
            CmsSeeder::class,
            FooterPagesSeeder::class,
            AccountingSeeder::class,
            AppVersionSeeder::class,
            SettingsSeeder::class,
            ExperienceV7Seeder::class,
        ]);

        $demoEnabled = filter_var(env('SEED_DEMO_DATA', false), FILTER_VALIDATE_BOOL);
        if (! app()->environment('production') && $demoEnabled) {
            $this->call(DemoStoreSeeder::class);
        }
    }
}
