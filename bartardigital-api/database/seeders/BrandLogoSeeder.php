<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Brand;
use Illuminate\Database\Seeder;

final class BrandLogoSeeder extends Seeder
{
    public function run(): void
    {
        $slugs = [
            'apple', 'samsung', 'xiaomi', 'asus', 'lenovo', 'sony', 'jbl', 'harman-kardon',
            'honor', 'realme', 'motorola', 'huawei', 'nokia', 'nothing', 'anker',
        ];

        Brand::query()->whereIn('slug', $slugs)->get()->each(function (Brand $brand): void {
            if (filled($brand->logo_path)) return;
            $brand->forceFill(['logo_path' => "/theme/img/brands/{$brand->slug}.svg"])->save();
        });
    }
}
