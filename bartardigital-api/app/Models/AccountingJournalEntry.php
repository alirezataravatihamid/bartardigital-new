<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class AccountingJournalEntry extends Model
{
    use HasUlids;

    protected $fillable = ['entry_no', 'entry_date', 'description', 'reference', 'source_type', 'source_id', 'status', 'created_by', 'posted_at'];
    protected function casts(): array { return ['entry_date' => 'date', 'posted_at' => 'datetime']; }
    public function lines(): HasMany { return $this->hasMany(AccountingJournalLine::class, 'journal_entry_id'); }
    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'created_by'); }
}
