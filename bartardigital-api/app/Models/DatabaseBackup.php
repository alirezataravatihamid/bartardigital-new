<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class DatabaseBackup extends Model
{
    use HasUlids;

    protected $fillable = ['name', 'disk', 'path', 'size_bytes', 'status', 'checksum', 'error_message', 'started_at', 'completed_at', 'metadata'];
    protected function casts(): array { return ['started_at' => 'datetime', 'completed_at' => 'datetime', 'metadata' => 'array']; }
}
