<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\AutoPricingRule;
use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\Permission;
use App\Models\Product;
use App\Models\ProductBulkBatch;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use App\Models\Seller;
use App\Models\SellerOffer;
use App\Models\Setting;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Catalog\AdvancedBulkEditor;
use App\Services\Catalog\BulkProductSnapshot;
use App\Services\Pricing\AutoPricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

final class AdvancedBulkEditorTest extends TestCase
{
    use RefreshDatabase;

    private User $actor;

    private AdvancedBulkEditor $editor;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actor = User::factory()->create();
        foreach (['catalog.manage', 'catalog.view', 'seller.panel.access', 'seller.offers.manage', 'orders.seller.manage'] as $slug) {
            $permission = Permission::query()->firstOrCreate(['slug' => $slug], ['name' => $slug, 'group' => 'test']);
            $this->actor->directPermissions()->attach($permission);
        }
        $this->editor = app(AdvancedBulkEditor::class);
    }

    #[Test]
    public function preview_does_not_write_and_reports_each_invalid_row(): void
    {
        [$product, $offer, $inventory] = $this->product();
        $before = $this->revision($product);
        $preview = $this->editor->preview([$this->row($product, ['offer_id' => $offer->id, 'price' => 1100, 'stock' => 3])]);
        self::assertSame(1, $preview['valid']);
        self::assertSame($before, $this->revision($product));
        self::assertDatabaseCount('product_bulk_batches', 0);
        self::assertDatabaseCount('inventory_movements', 0);
        $invalid = $this->editor->preview([$this->row($product, ['price' => 1500, 'compare_at_price' => 1000])]);
        self::assertSame('validation', $invalid['errors'][0]['code']);
        self::assertSame(10, (int) $inventory->fresh()->quantity);
    }

    #[Test]
    public function save_and_undo_preserve_reservations_and_record_stock_movements(): void
    {
        [$product, $offer, $inventory] = $this->product();
        $result = $this->save([$this->row($product, ['name' => 'Updated', 'price' => 1100, 'stock' => 3])]);
        self::assertSame(1, $result['updated']);
        self::assertSame(5, (int) $inventory->fresh()->quantity);
        self::assertSame(2, (int) $inventory->fresh()->reserved_quantity);
        self::assertSame(1100, (int) $offer->fresh()->price);
        self::assertDatabaseHas('inventory_movements', ['quantity_delta' => -5, 'offer_id' => $offer->id]);
        $undone = $this->editor->undo(ProductBulkBatch::findOrFail($result['batch_id']), $this->actor->id);
        self::assertSame(1, $undone['updated'], json_encode($undone));
        self::assertSame(10, (int) $inventory->fresh()->quantity);
        self::assertSame(2, (int) $inventory->fresh()->reserved_quantity);
        self::assertSame(1000, (int) $offer->fresh()->price);
        self::assertSame($product->name, $product->fresh()->name);
        self::assertDatabaseCount('product_price_histories', 2);
    }

    #[Test]
    public function reservations_created_after_save_block_undo(): void
    {
        [$product, , $inventory] = $this->product();
        $result = $this->save([$this->row($product, ['price' => 1100])]);
        $inventory->update(['reserved_quantity' => 3]);
        $undone = $this->editor->undo(ProductBulkBatch::findOrFail($result['batch_id']), $this->actor->id);
        self::assertSame(0, $undone['updated']);
        self::assertSame('conflict', $undone['errors'][0]['code']);
        self::assertSame(3, (int) $inventory->fresh()->reserved_quantity);
    }

    #[Test]
    public function stale_rows_fail_without_preventing_other_rows_from_saving(): void
    {
        [$first, $offer] = $this->product();
        [$second] = $this->product();
        $stale = $this->row($first, ['name' => 'Must not save']);
        $offer->update(['price' => 1050]);
        $result = $this->save([$stale, $this->row($second, ['name' => 'Saved'])]);
        self::assertSame([$second->id], $result['saved_ids']);
        self::assertSame('conflict', $result['errors'][0]['code']);
        self::assertSame($first->name, $first->fresh()->name);
        self::assertSame('Saved', $second->fresh()->name);
    }

    #[Test]
    public function a_failed_write_rolls_back_the_entire_product_row(): void
    {
        [$product, $offer, $inventory] = $this->product();
        $listener = static function (): never {
            throw new \RuntimeException('Simulated movement failure');
        };
        InventoryMovement::creating($listener);
        try {
            $result = $this->save([$this->row($product, ['name' => 'Must roll back', 'price' => 1100, 'stock' => 4])]);
        } finally {
            InventoryMovement::flushEventListeners();
        }
        self::assertSame(0, $result['updated']);
        self::assertSame('save_failed', $result['errors'][0]['code']);
        self::assertSame($product->name, $product->fresh()->name);
        self::assertSame(1000, (int) $offer->fresh()->price);
        self::assertSame(10, (int) $inventory->fresh()->quantity);
    }

    #[Test]
    public function repeated_request_is_idempotent_and_reused_key_rejects_different_data(): void
    {
        [$product] = $this->product();
        $rows = [$this->row($product, ['stock' => 4])];
        $key = (string) Str::uuid();
        $first = $this->editor->save($rows, $this->actor->id, $key);
        $retry = $this->editor->save($rows, $this->actor->id, $key);
        self::assertSame($first, $retry);
        self::assertDatabaseCount('inventory_movements', 1);
        self::assertDatabaseCount('product_bulk_batches', 1);
        $this->actingAs($this->actor)->postJson('/api/v1/admin/products/advanced-bulk', [
            'request_key' => $key, 'rows' => [$this->row($product, ['stock' => 7])],
        ])->assertUnprocessable()->assertJsonValidationErrors('request_key');
    }

    #[Test]
    public function warehouse_selection_cannot_modify_another_sellers_stock(): void
    {
        [$product, $offer, $inventory] = $this->product();
        [, , $otherInventory] = $this->product();
        $result = $this->save([$this->row($product, ['offer_id' => $offer->id, 'warehouse_id' => $otherInventory->warehouse_id, 'stock' => 50])]);
        self::assertSame(0, $result['updated']);
        self::assertSame('validation', $result['errors'][0]['code']);
        self::assertSame(10, (int) $inventory->fresh()->quantity);
        self::assertSame(10, (int) $otherInventory->fresh()->quantity);
    }

    #[Test]
    public function selected_warehouse_and_aggregate_stock_have_distinct_behavior(): void
    {
        [$product, $offer, $first, $seller] = $this->product();
        $warehouse = Warehouse::create(['seller_id' => $seller->id, 'name' => 'Second', 'code' => (string) Str::ulid(), 'is_active' => true]);
        $second = Inventory::create(['offer_id' => $offer->id, 'warehouse_id' => $warehouse->id, 'quantity' => 7, 'reserved_quantity' => 3, 'low_stock_threshold' => 4]);
        $result = $this->save([$this->row($product, ['warehouse_id' => $warehouse->id, 'stock' => 2])]);
        self::assertSame(1, $result['updated']);
        self::assertSame(10, (int) $first->fresh()->quantity);
        self::assertSame(5, (int) $second->fresh()->quantity);
        $this->save([$this->row($product, ['stock' => 1, 'low_stock_threshold' => 1])]);
        self::assertSame(1, (int) $offer->inventories()->get()->sum(fn ($item) => $item->availableQuantity()));
        self::assertSame(5, (int) $offer->inventories()->sum('reserved_quantity'));
        self::assertSame(1, (int) $offer->inventories()->max('low_stock_threshold'));
    }

    #[Test]
    public function ambiguous_offer_target_is_rejected_and_inactive_status_is_preserved(): void
    {
        [$product, $offer] = $this->product();
        $variant = ProductVariant::create(['product_id' => $product->id, 'name' => 'Second', 'sku' => (string) Str::ulid(), 'is_active' => true]);
        SellerOffer::create(['seller_id' => $offer->seller_id, 'variant_id' => $variant->id, 'price' => 800, 'status' => 'active']);
        $result = $this->editor->preview([$this->row($product, ['price' => 1100])]);
        self::assertSame('validation', $result['errors'][0]['code']);
        $offer->update(['status' => 'inactive']);
        $result = $this->save([$this->row($product, ['offer_id' => $offer->id, 'stock' => 5])]);
        self::assertSame(1, $result['updated']);
        self::assertSame('inactive', $offer->fresh()->status);
    }

    #[Test]
    public function http_validation_rejects_unknown_fields_missing_revision_and_invalid_dates(): void
    {
        [$product] = $this->product();
        $this->actingAs($this->actor)->postJson('/api/v1/admin/products/advanced-bulk', ['rows' => [['id' => $product->id, 'changes' => ['slug' => 'not-allowed']]]])
            ->assertUnprocessable()->assertJsonValidationErrors(['rows.0.expected_revision', 'rows.0.changes']);
        $result = $this->editor->preview([$this->row($product, ['sale_starts_at' => '2026-10-10', 'sale_ends_at' => '2026-10-01'])]);
        self::assertSame('validation', $result['errors'][0]['code']);
        $this->actingAs($this->actor)->postJson('/api/v1/admin/products/advanced-bulk/preview', ['rows' => [$this->row($product, ['category_id' => null])]])->assertUnprocessable();
    }

    #[Test]
    public function bulk_access_requires_permission_and_history_is_actor_scoped(): void
    {
        [$product] = $this->product();
        $batch = $this->save([$this->row($product, ['name' => 'Saved'])]);
        $other = User::factory()->create();
        $this->actingAs($other)->getJson('/api/v1/admin/products/advanced-bulk/history')->assertForbidden();
        $other->directPermissions()->attach(Permission::where('slug', 'catalog.manage')->firstOrFail());
        $this->actingAs($other)->getJson('/api/v1/admin/products/advanced-bulk/history')->assertOk()->assertJsonPath('data', []);
        $this->actingAs($other)->postJson('/api/v1/admin/products/advanced-bulk/'.$batch['batch_id'].'/undo')->assertForbidden();
        $this->actingAs($this->actor)->getJson('/api/v1/admin/products/advanced-bulk/history')->assertOk()->assertJsonCount(1, 'data')->assertJsonMissingPath('data.0.entries');
    }

    #[Test]
    public function seller_revisions_isolation_and_duplicate_create_preserve_stock(): void
    {
        [$product, $offer, $inventory, $seller] = $this->product();
        [, $otherOffer] = $this->product();
        $this->actor->sellers()->attach($seller, ['is_owner' => true]);
        $response = $this->actingAs($this->actor)->getJson('/api/v1/seller/offers?per_page=1')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $offer->id);
        $revision = $response->json('data.0.revision');
        $this->putJson('/api/v1/seller/offers/'.$otherOffer->id, ['price' => 1])->assertNotFound();
        $this->postJson('/api/v1/seller/offers', ['variant_id' => $offer->variant_id, 'price' => 1, 'stock' => 1])->assertConflict();
        self::assertSame(2, (int) $inventory->fresh()->reserved_quantity);
        self::assertSame(1000, (int) $offer->fresh()->price);
        $this->putJson('/api/v1/seller/offers/'.$offer->id, ['stock' => 3, 'expected_revision' => $revision])->assertOk()->assertJsonPath('data.stock', 3)->assertJsonPath('data.reserved_stock', 2);
        $this->putJson('/api/v1/seller/offers/'.$offer->id, ['stock' => 5, 'expected_revision' => $revision])->assertConflict();
        self::assertSame(5, (int) $inventory->fresh()->quantity);
    }

    #[Test]
    public function public_catalogue_does_not_expose_internal_prices_or_inventory_details(): void
    {
        [$product] = $this->product();
        $product->update(['buy_price' => 700, 'min_profit' => 50, 'pricing_reference' => 'private-reference']);
        $response = $this->getJson('/api/v1/products/'.$product->slug)->assertOk();
        foreach (['buy_price', 'min_profit', 'pricing_reference', 'bulk_revision', 'price_source', 'download_files'] as $field) {
            $response->assertJsonMissingPath('data.'.$field);
        }
        $response->assertJsonMissingPath('data.best_offer.inventories')->assertJsonMissingPath('data.variants.0.offers.0.inventories');
        $admin = $this->actingAs($this->actor)->getJson('/api/v1/admin/products/'.$product->id)->assertOk();
        self::assertSame(64, strlen($admin->json('data.bulk_revision')));
        $admin->assertJsonPath('data.buy_price', 700)->assertJsonPath('data.variants.0.offers.0.inventories.0.reserved', 2);
    }

    #[Test]
    public function automatic_pricing_does_not_overwrite_a_change_made_during_provider_request(): void
    {
        [$product, $offer, $inventory] = $this->product();
        $product->update(['auto_pricing_enabled' => true, 'pricing_reference' => 'test-reference']);
        Setting::updateOrCreate(['key' => 'pricing.dalga_token'], ['group' => 'pricing', 'value' => 'test-token']);
        $rule = AutoPricingRule::create(['name' => 'Test rule', 'category_key' => 'mobile', 'profit_multiplier' => 100, 'stock_quantity' => 10, 'interval_minutes' => 10]);
        Http::preventStrayRequests();
        Http::fake(function () use ($offer) {
            $offer->update(['price' => 1050]);

            return Http::response(['sell_sites' => ['min_price' => 1100]]);
        });
        $result = app(AutoPricingService::class)->runRule($rule, [$product->id]);
        self::assertSame(1, $result['failed']);
        self::assertSame(0, $result['updated']);
        self::assertSame(1050, (int) $offer->fresh()->price);
        self::assertSame(10, (int) $inventory->fresh()->quantity);
    }

    #[Test]
    public function automatic_pricing_preserves_reserved_stock_and_manual_inactive_status(): void
    {
        [$product, $offer, $inventory] = $this->product();
        $product->update(['auto_pricing_enabled' => true, 'pricing_reference' => 'test-reference', 'buy_price' => 900, 'min_profit' => 200]);
        $offer->update(['status' => 'inactive']);
        Setting::updateOrCreate(['key' => 'pricing.dalga_token'], ['group' => 'pricing', 'value' => 'test-token']);
        $rule = AutoPricingRule::create(['name' => 'Test rule', 'category_key' => 'mobile', 'profit_multiplier' => 100, 'stock_quantity' => 1, 'interval_minutes' => 10]);
        Http::preventStrayRequests();
        Http::fake(['*' => Http::response(['sell_sites' => ['min_price' => 1000]])]);
        $result = app(AutoPricingService::class)->runRule($rule, [$product->id]);
        self::assertSame(1, $result['updated'], json_encode($result));
        self::assertSame(1100, (int) $offer->fresh()->price);
        self::assertSame('inactive', $offer->fresh()->status);
        self::assertSame(2, (int) $inventory->fresh()->reserved_quantity);
        self::assertSame(2, (int) $inventory->fresh()->quantity);
        self::assertDatabaseCount('inventory_movements', 1);
    }

    #[Test]
    public function undo_removes_inventory_created_by_the_batch_without_touching_existing_reservations(): void
    {
        [$product, $offer, $inventory, $seller] = $this->product();
        $warehouse = Warehouse::create(['seller_id' => $seller->id, 'name' => 'Empty', 'code' => (string) Str::ulid(), 'is_active' => true]);
        $result = $this->save([$this->row($product, ['warehouse_id' => $warehouse->id, 'stock' => 4])]);
        self::assertSame(1, $result['updated']);
        self::assertDatabaseCount('inventories', 2);
        $undone = $this->editor->undo(ProductBulkBatch::findOrFail($result['batch_id']), $this->actor->id);
        self::assertSame(1, $undone['updated']);
        self::assertDatabaseCount('inventories', 1);
        self::assertSame(2, (int) $inventory->fresh()->reserved_quantity);
        self::assertSame(10, (int) $inventory->fresh()->quantity);
    }

    #[Test]
    public function bulk_image_changes_are_previewed_saved_and_reversible(): void
    {
        [$product] = $this->product();
        $product->update(['thumbnail_path' => '/storage/original.webp']);
        $rows = [$this->row($product, ['thumbnail_path' => '/storage/replacement.webp'])];
        $preview = $this->editor->preview($rows);

        self::assertSame('/storage/replacement.webp', $preview['rows'][0]['fields'][0]['after']);
        self::assertSame('/storage/original.webp', $product->fresh()->thumbnail_path);
        $result = $this->save($rows);
        self::assertSame(1, $result['updated']);
        self::assertSame('/storage/replacement.webp', $product->fresh()->thumbnail_path);
        $this->editor->undo(ProductBulkBatch::findOrFail($result['batch_id']), $this->actor->id);
        self::assertSame('/storage/original.webp', $product->fresh()->thumbnail_path);
    }

    private function product(): array
    {
        $key = (string) Str::ulid();
        $category = ProductCategory::create(['name' => 'Test category', 'slug' => 'category-'.$key, 'is_active' => true]);
        $product = Product::create(['category_id' => $category->id, 'name' => 'Product '.$key, 'slug' => 'product-'.$key, 'sku' => $key, 'status' => 'published', 'published_at' => now()->subDay()]);
        $variant = ProductVariant::create(['product_id' => $product->id, 'name' => 'Main', 'sku' => 'variant-'.$key, 'is_active' => true]);
        $seller = Seller::create(['name' => 'Seller '.$key, 'slug' => 'seller-'.$key, 'status' => 'active', 'commission_rate' => 5]);
        $offer = SellerOffer::create(['seller_id' => $seller->id, 'variant_id' => $variant->id, 'price' => 1000, 'compare_at_price' => 1200, 'status' => 'active']);
        $warehouse = Warehouse::create(['seller_id' => $seller->id, 'name' => 'Main', 'code' => $key, 'is_active' => true]);
        $inventory = Inventory::create(['offer_id' => $offer->id, 'warehouse_id' => $warehouse->id, 'quantity' => 10, 'reserved_quantity' => 2, 'low_stock_threshold' => 2]);

        return [$product, $offer, $inventory, $seller];
    }

    private function revision(Product $product): string
    {
        return app(BulkProductSnapshot::class)->revision($product->fresh('variants.offers.inventories'));
    }

    private function row(Product $product, array $changes): array
    {
        return ['id' => $product->id, 'expected_revision' => $this->revision($product), 'changes' => $changes];
    }

    private function save(array $rows): array
    {
        return $this->editor->save($rows, $this->actor->id, (string) Str::uuid());
    }
}
