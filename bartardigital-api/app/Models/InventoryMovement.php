<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class InventoryMovement extends Model
{
    use HasUlids;

    protected $fillable = ['offer_id', 'warehouse_id', 'actor_id', 'type', 'quantity_delta', 'quantity_after', 'reason', 'reference', 'metadata'];
    protected function casts(): array { return ['metadata' => 'array']; }
    public function offer(): BelongsTo { return $this->belongsTo(SellerOffer::class, 'offer_id'); }
    public function warehouse(): BelongsTo { return $this->belongsTo(Warehouse::class); }
    public function actor(): BelongsTo { return $this->belongsTo(User::class, 'actor_id'); }
}
