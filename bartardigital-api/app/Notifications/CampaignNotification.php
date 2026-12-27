<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\NotificationCampaign;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

final class CampaignNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly NotificationCampaign $campaign,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'campaign_id' => $this->campaign->id,
            'topic' => $this->campaign->topic,
            'title' => $this->campaign->title,
            'body' => $this->campaign->body,
            'data' => $this->campaign->data,
            'action_url' => $this->campaign->data['action_url'] ?? null,
        ];
    }
}
