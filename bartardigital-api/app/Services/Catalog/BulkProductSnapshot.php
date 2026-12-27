<?php

declare(strict_types=1);

namespace App\Services\Catalog;

use App\Models\Product;

final class BulkProductSnapshot
{
    public const PRODUCT_FIELDS = [
        'name', 'sku', 'category_id', 'brand_id', 'status', 'badge_text', 'catalog_visibility', 'catalog_order',
        'is_featured', 'sale_starts_at', 'sale_ends_at', 'sale_countdown_enabled', 'pricing_reference',
        'auto_pricing_enabled', 'buy_price', 'min_profit', 'short_description', 'allow_reviews', 'published_at', 'thumbnail_path',
    ];

    public const OFFER_FIELDS = ['price', 'compare_at_price', 'stock', 'low_stock_threshold', 'offer_status'];

    public function capture(Product $product): array
    {
        $product->loadMissing('variants.offers.inventories');
        $values = $product->only(self::PRODUCT_FIELDS);
        $offers = $product->variants->flatMap->offers->sortBy('id')->map(fn ($offer) => [
            'id' => $offer->id,
            'variant_id' => $offer->variant_id,
            'seller_id' => $offer->seller_id,
            'price' => (int) $offer->price,
            'compare_at_price' => $offer->compare_at_price === null ? null : (int) $offer->compare_at_price,
            'status' => $offer->status,
            'updated_at' => $offer->updated_at?->toISOString(),
            'inventories' => $offer->inventories->sortBy('id')->map(fn ($item) => [
                'id' => $item->id,
                'warehouse_id' => $item->warehouse_id,
                'quantity' => (int) $item->quantity,
                'reserved_quantity' => (int) $item->reserved_quantity,
                'low_stock_threshold' => (int) $item->low_stock_threshold,
                'updated_at' => $item->updated_at?->toISOString(),
            ])->values()->all(),
        ])->values()->all();

        return ['product' => $values, 'updated_at' => $product->updated_at?->toISOString(), 'offers' => $offers];
    }

    public function revision(Product $product): string
    {
        return $this->hash($this->capture($product));
    }

    public function hash(array $snapshot): string
    {
        return hash('sha256', json_encode($snapshot, JSON_THROW_ON_ERROR));
    }
}
