<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class ProductQuestion extends Model
{
    use HasUlids;

    protected $fillable = ['product_id', 'user_id', 'author_name', 'author_email', 'body', 'status', 'is_answered'];
    protected $casts = ['is_answered' => 'boolean'];

    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function answers(): HasMany { return $this->hasMany(ProductAnswer::class, 'question_id'); }
}
