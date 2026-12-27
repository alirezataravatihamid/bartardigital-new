<?php

declare(strict_types=1);

namespace App\Services\Marketplace;

use App\Models\SellerOffer;

final class SellerOfferSnapshot
{
    public function revision(SellerOffer $offer): string
    {
        $offer->loadMissing('inventories');

        return hash('sha256', json_encode([
            'price' => (int) $offer->price, 'compare_at_price' => $offer->compare_at_price === null ? null : (int) $offer->compare_at_price,
            'warranty' => $offer->warranty, 'status' => $offer->status, 'updated_at' => $offer->updated_at?->toISOString(),
            'inventories' => $offer->inventories->sortBy('id')->map(fn ($inventory) => [
                'id' => $inventory->id, 'quantity' => (int) $inventory->quantity, 'reserved' => (int) $inventory->reserved_quantity,
                'threshold' => (int) $inventory->low_stock_threshold, 'updated_at' => $inventory->updated_at?->toISOString(),
            ])->values()->all(),
        ], JSON_THROW_ON_ERROR));
    }
}
