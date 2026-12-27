<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class AccountingJournalLine extends Model
{
    use HasUlids;

    protected $fillable = ['journal_entry_id', 'account_id', 'description', 'debit', 'credit', 'party_type', 'party_id', 'meta'];
    protected function casts(): array { return ['meta' => 'array']; }
    public function entry(): BelongsTo { return $this->belongsTo(AccountingJournalEntry::class, 'journal_entry_id'); }
    public function account(): BelongsTo { return $this->belongsTo(AccountingAccount::class, 'account_id'); }
}
