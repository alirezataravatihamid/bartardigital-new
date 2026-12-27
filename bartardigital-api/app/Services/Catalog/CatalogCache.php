<?php

declare(strict_types=1);

namespace App\Services\Catalog;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

final class CatalogCache
{
    private const VERSION_KEY = 'catalog:version';

    public function remember(string $scope, array $payload, callable $resolver): mixed
    {
        $version = $this->version();
        $key = 'catalog:'.$version.':'.$scope.':'.hash('sha256', json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: serialize($payload));
        $seconds = $this->ttl();

        return Cache::remember($key, now()->addSeconds($seconds), $resolver);
    }

    public function bump(): void
    {
        if (! Cache::has(self::VERSION_KEY)) {
            Cache::forever(self::VERSION_KEY, 1);
        }
        Cache::increment(self::VERSION_KEY);
    }

    private function version(): int
    {
        return (int) Cache::rememberForever(self::VERSION_KEY, static fn (): int => 1);
    }

    private function ttl(): int
    {
        return max(15, min(3600, (int) Cache::remember(
            'performance:catalog-cache-seconds',
            now()->addMinutes(5),
            static fn (): int => (int) (Setting::query()->where('key', 'performance.catalog_cache_seconds')->first()?->value ?? 120),
        )));
    }
}
