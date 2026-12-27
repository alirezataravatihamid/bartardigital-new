<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
final class CouponUsage extends Model { use HasUlids; protected $fillable=['coupon_id','order_id','user_id','discount_amount']; }
