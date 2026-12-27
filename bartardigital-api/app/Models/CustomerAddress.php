<?php

declare(strict_types=1);
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
final class CustomerAddress extends Model { use HasUlids; protected $fillable=['user_id','title','recipient_name','mobile','province','city','address','latitude','longitude','postal_code','national_id','is_default']; protected function casts():array{return ['is_default'=>'boolean','latitude'=>'float','longitude'=>'float'];} public function user():BelongsTo{return $this->belongsTo(User::class);} }
