<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

final class ExperienceV7Seeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            ['key' => 'delivery.express3h.enabled', 'value' => true],
            ['key' => 'delivery.express3h.title', 'value' => 'ارسال ۳ ساعته'],
            ['key' => 'delivery.express3h.subtitle', 'value' => 'کالاهای آماده ارسال سریع در شهر شما'],
            ['key' => 'delivery.express3h.max_items', 'value' => 10],
            ['key' => 'delivery.express3h.product_ids', 'value' => []],
            ['key' => 'delivery.express3h.locations', 'value' => [
                ['province' => 'آذربایجان شرقی', 'cities' => ['تبریز']],
            ]],
        ];

        foreach ($defaults as $row) {
            Setting::query()->firstOrCreate(
                ['key' => $row['key']],
                ['group' => 'delivery', 'value' => $row['value'], 'is_public' => false],
            );
        }
    }
}
