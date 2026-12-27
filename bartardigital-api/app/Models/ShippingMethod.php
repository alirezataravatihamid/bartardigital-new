<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
final class ShippingMethod extends Model { use HasUlids; protected $fillable=['name','code','description','cost','free_above','estimated_days_min','estimated_days_max','zones','is_active','position']; protected function casts():array{return ['zones'=>'array','is_active'=>'boolean'];} public function costFor(int $subtotal):int{return $this->free_above!==null&&$subtotal>=$this->free_above?0:(int)$this->cost;} public function shippingZones():BelongsToMany{return $this->belongsToMany(ShippingZone::class,'shipping_method_zone')->withPivot(['cost','free_above','estimated_days_min','estimated_days_max','same_day','cutoff_time','is_active'])->withTimestamps();} public function deliverySlots():HasMany{return $this->hasMany(DeliverySlot::class);} }
