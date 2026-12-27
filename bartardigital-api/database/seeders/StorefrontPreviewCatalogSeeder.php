<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Warranty;
use App\Services\Catalog\CatalogCache;
use App\Services\Catalog\ProductCatalogAdminService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

final class StorefrontPreviewCatalogSeeder extends Seeder
{
    public function run(ProductCatalogAdminService $catalog, CatalogCache $cache): void
    {
        if (! app()->environment('local') || DB::connection()->getDriverName() !== 'sqlite') {
            throw new RuntimeException('This sample catalog is for a local SQLite preview database.');
        }

        $records = json_decode(file_get_contents(__DIR__.'/preview/bartar-public-catalog.json'), true, flags: JSON_THROW_ON_ERROR);
        $categories = ProductCategory::query()->pluck('id', 'slug');
        $warranty = Warranty::query()->where('is_active', true)->orderBy('position')->first();

        DB::transaction(function () use ($records, $catalog, $categories, $warranty): void {
            Product::query()
                ->where('short_description', 'محصول تستی کامل برای بررسی قیمت، چندفروشندگی، فروش ویژه، مقایسه، نمودار قیمت و تجربه صفحه محصول.')
                ->update(['status' => 'draft']);

            foreach ($records as $item) {
                $category = $categories->get($item['category']);
                if (! $category) {
                    throw new RuntimeException('Run DemoStoreSeeder before loading the preview catalog.');
                }

                $brand = $item['brand']
                    ? Brand::query()->firstOrCreate(['slug' => $item['brand']['slug']], [
                        'name' => $item['brand']['name'],
                        'is_active' => true,
                    ])
                    : null;
                $sku = 'BD-PREVIEW-'.$item['id'];
                $product = Product::query()->where('sku', $sku)->first();
                $previewWarranty = $warranty && ! $item['used']
                    ? [['warranty_id' => $warranty->id]]
                    : [];
                $data = [
                    'slug' => $item['slug'],
                    'sku' => $sku,
                    'name' => Str::limit($item['name'], 245),
                    'status' => 'published',
                    'category_id' => $category,
                    'brand_id' => $brand?->id,
                    'thumbnail_path' => $item['images'][0],
                    'gallery' => $item['images'],
                    'short_description' => $item['description'],
                    'authenticity' => $item['used'] ? 'used' : 'original',
                    'warranties' => $previewWarranty,
                    'variants' => [[
                        'sku' => $sku.'-01',
                        'name' => 'نسخه پیش‌نمایش',
                        'image_path' => $item['images'][0],
                        'price' => $item['price'],
                        'compare_at_price' => $item['regular'] > $item['price'] ? $item['regular'] : null,
                        'stock' => $item['available'] ? 3 : 0,
                    ]],
                ];

                if ($product) {
                    $catalog->update($product, $data);
                } else {
                    $catalog->create($data);
                }
            }
        });

        $cache->bump();
    }
}
