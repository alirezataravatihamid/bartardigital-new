<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
final class PaymentTransaction extends Model { use HasUlids; protected $fillable=['order_id','gateway','status','amount','authority','reference_id','request_payload','response_payload','verified_at']; protected function casts():array{return ['request_payload'=>'array','response_payload'=>'array','verified_at'=>'datetime'];} public function order():BelongsTo{return $this->belongsTo(Order::class);} }
