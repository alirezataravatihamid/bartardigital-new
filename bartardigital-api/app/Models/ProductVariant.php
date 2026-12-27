<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class ProductVariant extends Model
{
    use HasUlids;

    protected $fillable = ['product_id', 'sku', 'name', 'attributes', 'image_path', 'weight_grams', 'is_active'];
    protected function casts(): array
    {
        return ['attributes' => 'array', 'is_active' => 'boolean'];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function offers(): HasMany
    {
        return $this->hasMany(SellerOffer::class, 'variant_id');
    }
}
