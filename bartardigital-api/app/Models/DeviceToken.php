<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class DeviceToken extends Model
{
    use HasUlids;

    protected $fillable = ['user_id', 'platform', 'app_name', 'token', 'token_hash', 'device_name', 'last_seen_at', 'revoked_at'];
    protected function casts(): array
    {
        return ['last_seen_at' => 'datetime', 'revoked_at' => 'datetime', 'token' => 'encrypted'];
    }
}
