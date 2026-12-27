<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

final class SettingsService
{
    /**
     * @return array<string, mixed>
     */
    public function public(): array
    {
        return Cache::remember(
            'settings.public',
            now()->addMinutes(5),
            fn (): array => Setting::query()
                ->where('is_public', true)
                ->get()
                ->mapWithKeys(fn (Setting $setting): array => [
                    $setting->key => $setting->value,
                ])
                ->all(),
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function group(string $group): array
    {
        return Setting::query()
            ->where('group', $group)
            ->get()
            ->mapWithKeys(fn (Setting $setting): array => [
                $setting->key => $setting->value,
            ])
            ->all();
    }

    /**
     * @param list<array{key: string, value: mixed}> $items
     * @return array<string, mixed>
     */
    public function update(array $items): array
    {
        foreach ($items as $item) {
            $key = (string) $item['key'];
            $group = str_contains($key, '.') ? explode('.', $key, 2)[0] : 'general';
            $publicPrefixes = ['theme.', 'site.', 'seo.', 'cms.posts_per_page'];
            $isPublic = collect($publicPrefixes)->contains(fn (string $prefix): bool => str_starts_with($key, $prefix));

            Setting::query()->updateOrCreate(
                ['key' => $key],
                ['group' => $group, 'value' => $item['value'], 'is_public' => $isPublic],
            );
        }

        Cache::forget('settings.public');

        return $this->public();
    }
}
