<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
final class Seller extends Model { use HasUlids,SoftDeletes; protected $fillable=['name','slug','legal_name','email','mobile','logo_path','description','address','status','commission_rate','rating_average','rating_count','satisfaction_rate','on_time_delivery_rate','successful_orders','performance_badge']; protected function casts():array{return ['commission_rate'=>'decimal:2','rating_average'=>'decimal:2','satisfaction_rate'=>'decimal:2','on_time_delivery_rate'=>'decimal:2','address'=>'array'];} public function users():BelongsToMany{return $this->belongsToMany(User::class)->withPivot(['title','is_owner'])->withTimestamps();} public function offers():HasMany{return $this->hasMany(SellerOffer::class);} public function warehouses():HasMany{return $this->hasMany(Warehouse::class);} public function productRequests():HasMany{return $this->hasMany(SellerProductRequest::class);} public function reviews():HasMany{return $this->hasMany(SellerReview::class);} public function shipments():HasMany{return $this->hasMany(SellerShipment::class);} public function returnRequests():HasMany{return $this->hasMany(SellerReturnRequest::class);} public function settlements():HasMany{return $this->hasMany(SellerSettlement::class);} }
