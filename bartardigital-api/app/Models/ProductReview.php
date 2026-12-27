<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
final class ProductReview extends Model { use HasUlids; protected $fillable=['product_id','user_id','author_name','author_email','rating','title','body','status','is_verified_purchase','pros','cons']; protected function casts():array{return ['is_verified_purchase'=>'boolean','pros'=>'array','cons'=>'array'];} public function product():BelongsTo{return $this->belongsTo(Product::class);} public function user():BelongsTo{return $this->belongsTo(User::class);} }
