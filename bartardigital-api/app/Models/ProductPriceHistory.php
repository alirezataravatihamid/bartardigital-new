<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class ProductPriceHistory extends Model
{
    use HasUlids;

    protected $fillable = ['product_id', 'variant_id', 'offer_id', 'price', 'compare_at_price', 'stock', 'captured_at'];

    protected function casts(): array
    {
        return ['price' => 'integer', 'compare_at_price' => 'integer', 'stock' => 'integer', 'captured_at' => 'datetime'];
    }

    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    public function variant(): BelongsTo { return $this->belongsTo(ProductVariant::class); }
    public function offer(): BelongsTo { return $this->belongsTo(SellerOffer::class); }
}
