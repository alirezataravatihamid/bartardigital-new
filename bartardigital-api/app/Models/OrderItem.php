<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
final class OrderItem extends Model { use HasUlids; protected $fillable=['order_id','offer_id','warranty_id','seller_id','product_name','variant_name','sku','quantity','unit_price','cost_unit_price','warranty_price','warranty_name','line_total','snapshot']; protected function casts():array{return ['snapshot'=>'array'];} public function warranty():BelongsTo{return $this->belongsTo(Warranty::class);}
public function order():BelongsTo{return $this->belongsTo(Order::class);} public function offer():BelongsTo{return $this->belongsTo(SellerOffer::class);} public function seller():BelongsTo{return $this->belongsTo(Seller::class);} }
