<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class PriceAlert extends Model
{
    use HasUlids;

    protected $fillable = ['product_id', 'variant_id', 'user_id', 'mobile', 'email', 'target_price', 'notify_on_available', 'is_active', 'last_notified_at'];
    protected $casts = ['target_price' => 'integer', 'notify_on_available' => 'boolean', 'is_active' => 'boolean', 'last_notified_at' => 'datetime'];

    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    public function variant(): BelongsTo { return $this->belongsTo(ProductVariant::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
