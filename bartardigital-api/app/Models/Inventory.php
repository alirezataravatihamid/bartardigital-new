<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class Inventory extends Model
{
    use HasUlids;

    protected $fillable = ['offer_id', 'warehouse_id', 'quantity', 'reserved_quantity', 'low_stock_threshold'];
    public function offer(): BelongsTo
    {
        return $this->belongsTo(SellerOffer::class);
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function availableQuantity(): int
    {
        return max(0, $this->quantity - $this->reserved_quantity);
    }
}
