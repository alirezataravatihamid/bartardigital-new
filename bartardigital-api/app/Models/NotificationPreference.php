<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class NotificationPreference extends Model
{
    use HasUlids;

    protected $fillable = ['user_id', 'topic', 'database_enabled', 'push_enabled', 'email_enabled', 'sms_enabled'];
    protected function casts(): array
    {
        return ['database_enabled' => 'boolean', 'push_enabled' => 'boolean', 'email_enabled' => 'boolean', 'sms_enabled' => 'boolean'];
    }
}
