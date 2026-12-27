<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class SellerOffer extends Model
{
    use HasUlids;

    protected $fillable = ['seller_id', 'variant_id', 'seller_sku', 'price', 'compare_at_price', 'warranty', 'lead_time_days', 'status'];

    public function scopeLowStock(Builder $query): Builder
    {
        return $query->whereRaw('(SELECT COALESCE(SUM(CASE WHEN quantity > reserved_quantity THEN quantity - reserved_quantity ELSE 0 END), 0) FROM inventories WHERE inventories.offer_id = seller_offers.id) <= (SELECT CASE WHEN MAX(low_stock_threshold) > 1 THEN MAX(low_stock_threshold) ELSE 1 END FROM inventories WHERE inventories.offer_id = seller_offers.id)');
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(Seller::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'variant_id');
    }

    public function inventories(): HasMany
    {
        return $this->hasMany(Inventory::class, 'offer_id');
    }
}
