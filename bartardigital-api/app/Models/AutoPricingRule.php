<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class AutoPricingRule extends Model
{
    use HasUlids;

    protected $fillable = [
        'category_id', 'name', 'category_key', 'buy_sources', 'sell_sources', 'competition_percentage',
        'profit_multiplier', 'profit_ranges', 'stock_quantity', 'interval_minutes', 'disable_when_unpriced',
        'is_active', 'last_run_at', 'next_run_at', 'metadata',
    ];

    protected function casts(): array
    {
        return [
            'buy_sources' => 'array', 'sell_sources' => 'array', 'profit_ranges' => 'array', 'metadata' => 'array',
            'competition_percentage' => 'decimal:3', 'profit_multiplier' => 'decimal:2',
            'disable_when_unpriced' => 'boolean', 'is_active' => 'boolean', 'last_run_at' => 'datetime', 'next_run_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(ProductCategory::class, 'category_id');
    }
}
