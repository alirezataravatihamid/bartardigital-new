<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;

final class DemoStoreSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            return;
        }

        $this->call([
            EditorialDemoSeeder::class,
            EditorialScaleSeeder::class,
            EditorialMediaSeeder::class,
            DemoCatalogSeeder::class,
            EnterpriseMarketplaceSeeder::class,
        ]);
    }
}
