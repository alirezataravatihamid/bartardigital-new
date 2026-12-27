<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class MarketingContact extends Model
{
    use HasUlids;

    protected $fillable = ['email', 'first_name', 'last_name', 'source', 'status', 'last_synced_at', 'last_error', 'metadata'];
    protected function casts(): array { return ['last_synced_at' => 'datetime', 'metadata' => 'array']; }
}
