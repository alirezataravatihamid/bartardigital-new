<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\SellerOffer;
use Database\Seeders\DemoStoreSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class DemoStorefrontTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_store_has_complete_catalog_data(): void
    {
        $this->seed(DemoStoreSeeder::class);

        self::assertSame(28, Product::query()->count());
        self::assertSame(4, Product::query()->where('authenticity', 'used')->count());
        self::assertSame(81, ProductVariant::query()->count());
        self::assertSame(115, SellerOffer::query()->count());
    }

    public function test_used_catalog_returns_only_used_products(): void
    {
        $this->seed(DemoStoreSeeder::class);

        $response = $this->getJson('/api/v1/products?condition=used&per_page=48');

        $response->assertOk()->assertJsonCount(4, 'data');
        self::assertEqualsCanonicalizing(
            Product::query()->where('authenticity', 'used')->pluck('id')->all(),
            $response->json('data.*.id'),
        );
    }
    public function test_category_filters_resolve_slug_and_id(): void
    {
        $this->seed(DemoStoreSeeder::class);
        $category = \App\Models\ProductCategory::query()->where('slug', 'mobile')->firstOrFail();

        foreach ([$category->slug, $category->id] as $filter) {
            $query = '?category='.rawurlencode($filter);
            $result = $this->getJson('/api/v1/products'.$query)->assertOk();
            self::assertNotEmpty($result->json('data'));
            self::assertSame(['mobile'], array_values(array_unique($result->json('data.*.category.slug'))));
            $this->getJson('/api/v1/products/facets'.$query)->assertOk();
        }
    }
}
