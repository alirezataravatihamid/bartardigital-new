<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Coupon extends Model
{
    use HasUlids;

    protected $fillable = [
        'code', 'name', 'public_label', 'type', 'scope', 'application_mode', 'priority', 'is_stackable', 'show_in_storefront',
        'amount', 'minimum_amount', 'maximum_amount', 'minimum_items', 'maximum_discount', 'usage_limit', 'usage_limit_per_user',
        'used_count', 'starts_at', 'expires_at', 'is_active', 'conditions',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
            'is_active' => 'boolean',
            'is_stackable' => 'boolean',
            'show_in_storefront' => 'boolean',
            'conditions' => 'array',
        ];
    }

    public function usages(): HasMany
    {
        return $this->hasMany(CouponUsage::class);
    }

    public function discountFor(int $subtotal): int
    {
        if (! $this->is_active || ($this->starts_at && $this->starts_at->isFuture()) || ($this->expires_at && $this->expires_at->isPast())) return 0;
        if ($subtotal < (int) $this->minimum_amount || ($this->maximum_amount !== null && $subtotal > (int) $this->maximum_amount)) return 0;
        if ($this->usage_limit !== null && $this->used_count >= $this->usage_limit) return 0;
        $discount = match ($this->type) {
            'fixed' => (int) $this->amount,
            'fixed_total' => max(0, $subtotal - (int) $this->amount),
            default => (int) floor($subtotal * ((int) $this->amount / 100)),
        };
        if ($this->maximum_discount !== null) $discount = min($discount, (int) $this->maximum_discount);
        return min($subtotal, max(0, $discount));
    }
}
