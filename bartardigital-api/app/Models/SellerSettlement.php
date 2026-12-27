<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class SellerSettlement extends Model
{
    use HasUlids;

    protected $fillable = ['seller_id', 'reference', 'period_from', 'period_to', 'gross_amount', 'commission_amount', 'adjustment_amount', 'net_amount', 'status', 'due_at', 'paid_at', 'note'];

    protected function casts(): array
    {
        return ['period_from' => 'date', 'period_to' => 'date', 'due_at' => 'date', 'paid_at' => 'datetime'];
    }

    public function seller(): BelongsTo { return $this->belongsTo(Seller::class); }
}
