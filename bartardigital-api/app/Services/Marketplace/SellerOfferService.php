<?php

declare(strict_types=1);

namespace App\Services\Marketplace;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Seller;
use App\Models\SellerOffer;
use App\Models\Warehouse;
use App\Services\Catalog\BulkOfferWriter;
use App\Services\Catalog\CatalogCache;
use Illuminate\Support\Facades\DB;

final class SellerOfferService
{
    public function __construct(private readonly BulkOfferWriter $writer, private readonly CatalogCache $cache, private readonly SellerOfferSnapshot $snapshot) {}

    public function create(Seller $seller, array $data, string $actorId): SellerOffer
    {
        $offer = DB::transaction(function () use ($seller, $data, $actorId): SellerOffer {
            $variant = ProductVariant::query()->findOrFail($data['variant_id']);
            $product = Product::query()->published()->lockForUpdate()->findOrFail($variant->product_id);
            abort_unless($variant->is_active, 422, 'این تنوع برای فروش فعال نیست.');
            abort_if(SellerOffer::query()->where('seller_id', $seller->id)->where('variant_id', $variant->id)->exists(), 409, 'این پیشنهاد فروش قبلاً ثبت شده است؛ از ویرایش قیمت و موجودی استفاده کنید.');
            $offer = SellerOffer::query()->create([
                'seller_id' => $seller->id, 'variant_id' => $variant->id,
                'seller_sku' => $data['seller_sku'] ?? null,
                'price' => $data['price'], 'compare_at_price' => $data['compare_at_price'] ?? null,
                'warranty' => $data['warranty'] ?? null, 'lead_time_days' => $data['lead_time_days'] ?? 0,
                'status' => $data['stock'] > 0 ? 'active' : 'out_of_stock',
            ]);
            $warehouse = Warehouse::query()->firstOrCreate(
                ['seller_id' => $seller->id, 'code' => 'seller-'.$seller->id],
                ['name' => 'انبار اصلی '.$seller->name, 'is_active' => true],
            );
            $product->load('variants.offers.inventories');
            $writer = $this->writer;
            $changes = ['offer_id' => $offer->id, 'warehouse_id' => $warehouse->id, 'stock' => $data['stock'], 'low_stock_threshold' => $data['low_stock_threshold'] ?? 2];
            $writer->resolve($product, $changes);
            $writer->write($product, $offer, $changes, $actorId, 'seller-create');

            return $offer;
        }, 3);
        $this->cache->bump();

        return $offer;
    }

    public function update(Seller $seller, SellerOffer $offer, array $data, string $actorId): void
    {
        DB::transaction(function () use ($seller, $offer, $data, $actorId): void {
            $product = Product::query()->lockForUpdate()->findOrFail($offer->variant->product_id);
            $offer = SellerOffer::query()->where('seller_id', $seller->id)->lockForUpdate()->findOrFail($offer->id);
            $offer->load(['inventories' => fn ($query) => $query->orderBy('id')->lockForUpdate()]);
            if (isset($data['expected_revision']) && ! hash_equals($this->snapshot->revision($offer), $data['expected_revision'])) {
                abort(409, 'قیمت یا موجودی این کالا تغییر کرده است. اطلاعات را تازه‌سازی و دوباره بررسی کنید.');
            }
            $product->load('variants.offers.inventories');
            $changes = collect($data)->except(['warranty', 'expected_revision', 'status'])->all();
            $changes['offer_id'] = $offer->id;
            if (isset($data['status'])) {
                $changes['offer_status'] = $data['status'];
            }
            $writer = $this->writer;
            $resolved = $writer->resolve($product, $changes);
            if ($resolved) {
                $writer->write($product, $offer, $changes, $actorId, 'seller-edit');
            }
            if (array_key_exists('warranty', $data)) {
                $offer->update(['warranty' => $data['warranty']]);
            }
        }, 3);

        $this->cache->bump();
    }
}
