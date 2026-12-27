<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

final class DalgaPreviewTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $user = User::factory()->create();
        $permission = Permission::create(['name' => 'Catalog', 'slug' => 'catalog.manage', 'group' => 'catalog']);
        $user->directPermissions()->attach($permission);
        $this->actingAs($user);
        Http::preventStrayRequests();
        Setting::updateOrCreate(['key' => 'pricing.dalga_token'], ['group' => 'pricing', 'value' => 'test-only-token', 'is_public' => false]);
        Setting::updateOrCreate(['key' => 'pricing.dalga_base_url'], ['group' => 'pricing', 'value' => 'https://dalga.example.test/products', 'is_public' => false]);
    }

    #[Test]
    public function preview_maps_provider_prices_and_never_creates_products(): void
    {
        Http::fake(['dalga.example.test/*' => Http::response([
            'product' => ['name' => 'Test phone', 'images' => ['https://images.example.test/one.webp']],
            'buy_sites' => ['min_price' => 700, 'source' => 'Wholesale'],
            'sell_sites' => ['min_price' => 1000, 'source' => 'Retail'],
        ])]);
        $this->postJson('/api/v1/admin/products/dalga-preview', ['reference' => 'phone-123', 'category' => 'mobile'])
            ->assertOk()->assertJsonPath('data.buy_price', 700)->assertJsonPath('data.sell_price', 1000)->assertJsonPath('data.sell_source', 'Retail');
        Http::assertSent(fn (Request $request) => $request->hasHeader('Authorization', 'Bearer test-only-token') && $request['id'] === 'phone-123' && $request['category'] === 'mobile');
        self::assertDatabaseCount('products', 0);
        self::assertDatabaseCount('product_bulk_batches', 0);
    }

    #[Test]
    public function provider_failure_returns_an_actionable_error_without_a_write(): void
    {
        Http::fake(['dalga.example.test/*' => Http::response(['message' => 'Unavailable'], 503)]);
        $response = $this->postJson('/api/v1/admin/products/dalga-preview', ['reference' => 'phone-123', 'category' => 'mobile']);
        $response->assertUnprocessable();
        self::assertDatabaseCount('products', 0);
    }

    #[Test]
    public function invalid_provider_payload_is_rejected(): void
    {
        Http::fake(['dalga.example.test/*' => Http::response('invalid response', 200, ['Content-Type' => 'text/plain'])]);
        $this->postJson('/api/v1/admin/products/dalga-preview', ['reference' => 'phone-123', 'category' => 'mobile'])->assertUnprocessable();
    }
}
