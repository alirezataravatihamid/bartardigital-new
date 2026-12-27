<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class SellerShipment extends Model
{
    use HasUlids;
    protected $fillable=['seller_id','order_id','status','carrier_name','tracking_code','note','shipped_at','delivered_at'];
    protected function casts(): array { return ['shipped_at'=>'datetime','delivered_at'=>'datetime']; }
    public function seller(): BelongsTo { return $this->belongsTo(Seller::class); }
    public function order(): BelongsTo { return $this->belongsTo(Order::class); }
}
