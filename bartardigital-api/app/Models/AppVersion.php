<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class AppVersion extends Model
{
    use HasUlids;

    protected $fillable = ['app_name', 'platform', 'latest_version', 'minimum_version', 'force_update', 'maintenance',
        'store_url', 'message', 'metadata'];
    protected function casts(): array
    {
        return ['force_update' => 'boolean', 'maintenance' => 'boolean', 'metadata' => 'array'];
    }
}
