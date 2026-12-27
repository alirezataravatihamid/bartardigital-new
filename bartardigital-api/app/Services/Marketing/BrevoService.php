<?php

declare(strict_types=1);

namespace App\Services\Marketing;

use App\Models\MarketingContact;
use App\Models\Setting;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class BrevoService
{
    public function syncPending(int $limit = 100): array
    {
        if (! (bool) $this->setting('marketing.brevo_enabled', false)) return ['synced' => 0, 'failed' => 0, 'disabled' => true];
        $apiKey = (string) $this->setting('marketing.brevo_api_key', '');
        if ($apiKey === '') throw new RuntimeException('کلید API سرویس Brevo ثبت نشده است.');
        $listIds = array_values(array_map('intval', array_filter((array) $this->setting('marketing.brevo_list_ids', []))));
        $synced = 0; $failed = 0;
        foreach (MarketingContact::query()->whereIn('status', ['pending', 'failed'])->orderBy('updated_at')->limit(min(500, max(1, $limit)))->get() as $contact) {
            try {
                $payload = [
                    'email' => $contact->email,
                    'attributes' => array_filter(['FIRSTNAME' => $contact->first_name, 'LASTNAME' => $contact->last_name]),
                    'updateEnabled' => true,
                ];
                if ($listIds !== []) $payload['listIds'] = $listIds;
                $response = Http::withHeaders(['api-key' => $apiKey])->acceptJson()->timeout(20)->post('https://api.brevo.com/v3/contacts', $payload);
                if (! $response->successful() && $response->status() !== 204) throw new RuntimeException((string) ($response->json('message') ?: 'HTTP '.$response->status()));
                $contact->update(['status' => 'synced', 'last_synced_at' => now(), 'last_error' => null]);
                $synced++;
            } catch (\Throwable $e) {
                $contact->update(['status' => 'failed', 'last_error' => mb_substr($e->getMessage(), 0, 1000)]);
                $failed++;
            }
        }
        return compact('synced', 'failed');
    }

    public function upsert(?string $email, ?string $name, string $source): void
    {
        $email = mb_strtolower(trim((string) $email));
        if ($email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) return;
        $parts = preg_split('/\s+/u', trim((string) $name), 2) ?: [];
        $contact = MarketingContact::query()->firstOrNew(['email' => $email]);
        $next = [
            'first_name' => $parts[0] ?? null,
            'last_name' => $parts[1] ?? null,
            'source' => $source,
        ];
        $changed = ! $contact->exists;
        foreach ($next as $field => $value) {
            if ($contact->{$field} !== $value) $changed = true;
            $contact->{$field} = $value;
        }
        if ($changed) {
            $contact->status = 'pending';
            $contact->last_error = null;
        }
        $contact->save();
    }

    private function setting(string $key, mixed $default): mixed
    {
        return Setting::query()->where('key', $key)->first()?->value ?? $default;
    }
}
