<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\DeviceToken;
use App\Models\NotificationDelivery;
use App\Services\Push\FcmClient;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Throwable;

final class SendPushNotification implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 3;

    /** @var list<int> */
    public array $backoff = [10, 60, 300];

    /**
     * @param array<string, scalar|null> $data
     */
    public function __construct(
        public readonly string $deviceTokenId,
        public readonly string $title,
        public readonly string $body,
        public readonly array $data = [],
        public readonly ?string $deliveryId = null,
    ) {
        $this->onQueue('notifications');
    }

    public function handle(FcmClient $client): void
    {
        $device = DeviceToken::query()
            ->whereNull('revoked_at')
            ->find($this->deviceTokenId);

        if ($device === null) {
            $this->markDelivery('skipped', error: 'Device token is missing or revoked.');

            return;
        }

        try {
            $response = $client->send(
                token: $device->token,
                title: $this->title,
                body: $this->body,
                data: $this->data,
            );

            $this->markDelivery(
                status: ($response['skipped'] ?? false) ? 'skipped' : 'sent',
                providerMessageId: is_string($response['name'] ?? null)
                    ? $response['name']
                    : null,
            );
        } catch (Throwable $exception) {
            if ($this->isInvalidTokenError($exception)) {
                $device->update(['revoked_at' => now()]);
                $this->markDelivery('failed', error: 'Device token is no longer registered.');

                return;
            }

            $this->markDelivery('failed', error: $exception->getMessage());

            throw $exception;
        }
    }

    private function isInvalidTokenError(Throwable $exception): bool
    {
        $message = strtoupper($exception->getMessage());

        return str_contains($message, 'UNREGISTERED')
            || str_contains($message, 'INVALID_ARGUMENT');
    }

    private function markDelivery(
        string $status,
        ?string $providerMessageId = null,
        ?string $error = null,
    ): void {
        if ($this->deliveryId === null) {
            return;
        }

        NotificationDelivery::query()
            ->whereKey($this->deliveryId)
            ->update([
                'status' => $status,
                'provider_message_id' => $providerMessageId,
                'error' => $error,
                'sent_at' => in_array($status, ['sent', 'skipped'], true) ? now() : null,
            ]);
    }
}
