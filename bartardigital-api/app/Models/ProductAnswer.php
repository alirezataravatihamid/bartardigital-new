<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class ProductAnswer extends Model
{
    use HasUlids;

    protected $fillable = ['question_id', 'user_id', 'seller_id', 'author_name', 'body', 'status', 'is_official'];
    protected $casts = ['is_official' => 'boolean'];

    public function question(): BelongsTo { return $this->belongsTo(ProductQuestion::class, 'question_id'); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function seller(): BelongsTo { return $this->belongsTo(Seller::class); }
}
