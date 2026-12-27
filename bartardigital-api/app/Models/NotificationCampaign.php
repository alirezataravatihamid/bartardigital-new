<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class NotificationCampaign extends Model
{
    use HasUlids;

    protected $fillable = ['created_by', 'title', 'body', 'topic', 'audience_type', 'audience_filter', 'channels', 'data',
        'status', 'scheduled_at', 'sent_at', 'statistics'];
    protected function casts(): array
    {
        return ['audience_filter' => 'array', 'channels' => 'array', 'data' => 'array', 'statistics' => 'array', 'scheduled_at' => 'datetime',
            'sent_at' => 'datetime'];
    }

    public function deliveries(): HasMany
    {
        return $this->hasMany(NotificationDelivery::class, 'campaign_id');
    }
}
