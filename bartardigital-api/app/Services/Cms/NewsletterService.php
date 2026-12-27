<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsNewsletterSubscriber;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;

final class NewsletterService
{
    /**
     * @return LengthAwarePaginator<CmsNewsletterSubscriber>
     */
    public function paginate(int $perPage = 30): LengthAwarePaginator
    {
        return CmsNewsletterSubscriber::query()
            ->latest()
            ->paginate($perPage);
    }

    /** @param array<string, mixed> $data */
    public function subscribe(array $data): CmsNewsletterSubscriber
    {
        $subscriber = CmsNewsletterSubscriber::query()->firstOrNew([
            'email' => mb_strtolower($data['email']),
        ]);

        $subscriber->fill([
            'name' => $data['name'] ?? $subscriber->name,
            'status' => 'pending',
            'confirmation_token' => hash('sha256', Str::random(64)),
            'confirmed_at' => null,
            'unsubscribed_at' => null,
            'preferences' => $data['preferences'] ?? $subscriber->preferences,
        ])->save();

        return $subscriber;
    }

    public function confirm(string $token): CmsNewsletterSubscriber
    {
        $subscriber = CmsNewsletterSubscriber::query()
            ->where('confirmation_token', $token)
            ->firstOrFail();

        $subscriber->update([
            'status' => 'subscribed',
            'confirmed_at' => now(),
            'confirmation_token' => null,
            'unsubscribed_at' => null,
        ]);

        return $subscriber->fresh();
    }

    public function unsubscribe(string $email): void
    {
        CmsNewsletterSubscriber::query()
            ->where('email', mb_strtolower($email))
            ->update([
                'status' => 'unsubscribed',
                'unsubscribed_at' => now(),
                'confirmation_token' => null,
            ]);
    }
}
