<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

final class Warranty extends Model
{
    use HasUlids;

    protected $fillable = ['name','code','provider_name','description','duration_months','pricing_type','amount','min_amount','max_amount','is_active','position'];
    protected function casts(): array { return ['duration_months'=>'integer','amount'=>'integer','min_amount'=>'integer','max_amount'=>'integer','is_active'=>'boolean','position'=>'integer']; }
    public function products(): BelongsToMany { return $this->belongsToMany(Product::class)->withPivot(['pricing_type','amount','min_amount','max_amount','is_default','position'])->withTimestamps(); }

    public function priceFor(int $basePrice, ?object $pivot = null): int
    {
        $type = $pivot?->pricing_type ?: $this->pricing_type;
        $amount = $pivot?->amount ?? $this->amount;
        $min = $this->min_amount;
        $max = $pivot?->max_amount ?? $this->max_amount;
        $price = $type === 'percent' ? (int) round($basePrice * ((float) $amount / 100)) : (int) $amount;
        if ($min !== null) $price = max($price, (int) $min);
        if ($max !== null) $price = min($price, (int) $max);
        return max(0, $price);
    }
}
