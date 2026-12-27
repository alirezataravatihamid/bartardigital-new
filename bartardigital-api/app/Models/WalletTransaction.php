<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

final class WalletTransaction extends Model
{
    use HasUlids;
    protected $fillable = ['wallet_account_id','user_id','direction','type','amount','balance_after','reference','source_type','source_id','description','meta'];
    protected function casts(): array { return ['amount'=>'integer','balance_after'=>'integer','meta'=>'array']; }
    public function wallet(): BelongsTo { return $this->belongsTo(WalletAccount::class, 'wallet_account_id'); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function source(): MorphTo { return $this->morphTo(); }
}
