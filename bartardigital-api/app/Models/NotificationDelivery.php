<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class NotificationDelivery extends Model
{
    use HasUlids;

    protected $fillable = ['campaign_id', 'user_id', 'channel', 'status', 'provider_message_id', 'error', 'sent_at',
        'delivered_at', 'clicked_at'];
    protected function casts(): array
    {
        return ['sent_at' => 'datetime', 'delivered_at' => 'datetime', 'clicked_at' => 'datetime'];
    }
}
