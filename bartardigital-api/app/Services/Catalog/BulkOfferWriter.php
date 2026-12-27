<?php

declare(strict_types=1);

namespace App\Services\Catalog;

use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\ProductPriceHistory;
use App\Models\SellerOffer;
use App\Models\Warehouse;
use Illuminate\Validation\ValidationException;

final class BulkOfferWriter
{
    public function resolve(Product $product, array $changes): ?SellerOffer
    {
        if (! array_intersect(BulkProductSnapshot::OFFER_FIELDS, array_keys($changes))) {
            return null;
        }

        $offers = $product->variants->flatMap->offers;
        $offer = ! empty($changes['offer_id']) ? $offers->firstWhere('id', $changes['offer_id']) : ($offers->count() === 1 ? $offers->first() : null);
        if (! $offer) {
            throw ValidationException::withMessages(['offer_id' => 'پیشنهاد فروش و تنوع مقصد را مشخص کنید.']);
        }

        if (! empty($changes['warehouse_id']) && ! Warehouse::query()->whereKey($changes['warehouse_id'])->where('seller_id', $offer->seller_id)->where('is_active', true)->exists()) {
            throw ValidationException::withMessages(['warehouse_id' => 'انبار انتخاب‌شده فعال نیست یا متعلق به این فروشنده نیست.']);
        }

        $price = (int) ($changes['price'] ?? $offer->price);
        $compare = array_key_exists('compare_at_price', $changes) ? $changes['compare_at_price'] : $offer->compare_at_price;
        if ($compare !== null && (int) $compare > 0 && (int) $compare < $price) {
            throw ValidationException::withMessages(['compare_at_price' => 'قیمت قبل از تخفیف نباید کمتر از قیمت فروش باشد.']);
        }

        if (array_key_exists('stock', $changes) || array_key_exists('low_stock_threshold', $changes)) {
            $this->warehouse($offer, $changes);
        }

        return $offer;
    }

    public function write(Product $product, SellerOffer $offer, array $changes, ?string $actorId, string $reference): void
    {
        $offerPayload = array_intersect_key($changes, array_flip(['price', 'compare_at_price']));
        if (array_key_exists('offer_status', $changes)) {
            $offerPayload['status'] = $changes['offer_status'];
        }
        if ($offerPayload) {
            $offer->update($offerPayload);
        }

        if (array_key_exists('stock', $changes) || array_key_exists('low_stock_threshold', $changes)) {
            $warehouse = $this->warehouse($offer, $changes);
            $primary = Inventory::query()->firstOrCreate(
                ['offer_id' => $offer->id, 'warehouse_id' => $warehouse->id],
                ['quantity' => 0, 'reserved_quantity' => 0, 'low_stock_threshold' => 0],
            );
            $inventories = $offer->inventories()->orderBy('id')->lockForUpdate()->get();
            $primary = $inventories->firstWhere('id', $primary->id);
            $targets = ! empty($changes['warehouse_id']) ? collect([$primary]) : $inventories;
            if (array_key_exists('stock', $changes)) {
                $delta = (int) $changes['stock'] - (int) $targets->sum(fn ($item) => $item->availableQuantity());
                if ($delta > 0) {
                    $this->adjust($primary, $delta, $actorId, $reference);
                } elseif ($delta < 0) {
                    $remaining = -$delta;
                    foreach ($targets as $item) {
                        $take = min($remaining, $item->availableQuantity());
                        if ($take > 0) {
                            $this->adjust($item, -$take, $actorId, $reference);
                            $remaining -= $take;
                        }
                    }
                }
            }
            if (array_key_exists('low_stock_threshold', $changes)) {
                foreach ($targets as $inventory) {
                    $inventory->update(['low_stock_threshold' => $changes['low_stock_threshold']]);
                }
            }
            if (! array_key_exists('offer_status', $changes) && $offer->status !== 'inactive') {
                $available = $offer->inventories()->get()->sum(fn ($item) => $item->availableQuantity());
                $offer->update(['status' => $available > 0 ? 'active' : 'out_of_stock']);
            }
        }

        $this->recordPrice($product, $offer);
    }

    public function recordPrice(Product $product, SellerOffer $offer): void
    {
        ProductPriceHistory::query()->create([
            'product_id' => $product->id, 'variant_id' => $offer->variant_id, 'offer_id' => $offer->id,
            'price' => (int) $offer->price, 'compare_at_price' => $offer->compare_at_price,
            'stock' => (int) $offer->inventories()->get()->sum(fn ($item) => $item->availableQuantity()), 'captured_at' => now(),
        ]);
    }

    private function warehouse(SellerOffer $offer, array $changes): Warehouse
    {
        $query = Warehouse::query()->where('seller_id', $offer->seller_id)->where('is_active', true);
        $warehouse = ! empty($changes['warehouse_id'])
            ? $query->find($changes['warehouse_id'])
            : (clone $query)->whereIn('id', $offer->inventories->pluck('warehouse_id'))->orderBy('id')->first() ?? $query->orderBy('id')->first();
        if (! $warehouse) {
            throw ValidationException::withMessages(['warehouse_id' => 'ابتدا یک انبار فعال برای فروشنده بسازید.']);
        }

        return $warehouse;
    }

    public function adjust(Inventory $inventory, int $delta, ?string $actorId, string $reference): void
    {
        if ($delta === 0) {
            return;
        }
        $inventory->update(['quantity' => (int) $inventory->quantity + $delta]);
        InventoryMovement::query()->create([
            'offer_id' => $inventory->offer_id, 'warehouse_id' => $inventory->warehouse_id, 'actor_id' => $actorId,
            'type' => 'adjustment', 'quantity_delta' => $delta, 'quantity_after' => $inventory->quantity,
            'reason' => match (true) {
                str_starts_with($reference, 'seller-') => 'ویرایش موجودی فروشنده', str_starts_with($reference, 'dalga:') => 'قیمت‌گذاری خودکار', str_starts_with($reference, 'undo:') => 'بازگردانی ویرایش گروهی', default => 'ویرایش گروهی محصولات'
            }, 'reference' => $reference,
        ]);
    }
}
