<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
final class Order extends Model { use HasUlids; protected $fillable=['number','user_id','customer_name','email','mobile','coupon_id','shipping_method_id','delivery_slot_id','delivery_date','delivery_window_label','status','currency','subtotal','discount_total','discount_breakdown','shipping_total','wallet_total','grand_total','shipping_address','billing_address','payment_method','payment_status','customer_note','admin_note','tracking_code','paid_at','shipped_at','completed_at','cancelled_at']; protected function casts():array{return ['shipping_address'=>'array','billing_address'=>'array','discount_breakdown'=>'array','paid_at'=>'datetime','shipped_at'=>'datetime','completed_at'=>'datetime','cancelled_at'=>'datetime','delivery_date'=>'date'];} public function user():BelongsTo{return $this->belongsTo(User::class);} public function coupon():BelongsTo{return $this->belongsTo(Coupon::class);} public function shippingMethod():BelongsTo{return $this->belongsTo(ShippingMethod::class);} public function deliverySlot():BelongsTo{return $this->belongsTo(DeliverySlot::class);} public function items():HasMany{return $this->hasMany(OrderItem::class);} public function transactions():HasMany{return $this->hasMany(PaymentTransaction::class);} }
