<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class DeliverySlot extends Model
{
    use HasUlids;
    protected $fillable = ['shipping_method_id','shipping_zone_id','label','weekdays','starts_at','ends_at','capacity','extra_cost','lead_time_minutes','is_active','position'];
    protected function casts(): array { return ['weekdays'=>'array','capacity'=>'integer','extra_cost'=>'integer','lead_time_minutes'=>'integer','is_active'=>'boolean','position'=>'integer']; }
    public function shippingMethod(): BelongsTo { return $this->belongsTo(ShippingMethod::class); }
    public function zone(): BelongsTo { return $this->belongsTo(ShippingZone::class, 'shipping_zone_id'); }
}
