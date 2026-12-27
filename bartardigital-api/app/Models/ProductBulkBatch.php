<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class ProductBulkBatch extends Model
{
    use HasUlids;

    protected $fillable = ['actor_id', 'request_key', 'payload_hash', 'status', 'entries', 'result', 'reverted_at'];

    protected function casts(): array
    {
        return ['entries' => 'array', 'result' => 'array', 'reverted_at' => 'datetime'];
    }
}
