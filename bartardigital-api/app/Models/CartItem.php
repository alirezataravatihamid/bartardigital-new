<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
final class CartItem extends Model { use HasUlids; protected $fillable=['cart_id','offer_id','warranty_id','quantity','unit_price','warranty_price']; public function cart():BelongsTo{return $this->belongsTo(Cart::class);} public function offer():BelongsTo{return $this->belongsTo(SellerOffer::class);} public function warranty():BelongsTo{return $this->belongsTo(Warranty::class);} }
