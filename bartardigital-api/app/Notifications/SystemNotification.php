<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

final class SystemNotification extends Notification
{
    use Queueable;

    /** @param array<string, mixed> $data */
    public function __construct(
        private readonly string $topic,
        private readonly string $title,
        private readonly string $body,
        private readonly array $data = [],
    ) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        return [
            'topic' => $this->topic,
            'title' => $this->title,
            'body' => $this->body,
            'action_url' => $this->data['action_url'] ?? null,
            'severity' => $this->data['severity'] ?? 'info',
            'entity_type' => $this->data['entity_type'] ?? null,
            'entity_id' => $this->data['entity_id'] ?? null,
            'meta' => $this->data,
        ];
    }
}
