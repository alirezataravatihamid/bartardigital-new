<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\DatabaseBackup;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Carbon;

final class SystemHealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $database = ['ok' => false, 'driver' => (string) config('database.default'), 'version' => null, 'latency_ms' => null];
        try {
            $start = hrtime(true);
            $version = DB::selectOne('select version() as version');
            $database['latency_ms'] = round((hrtime(true) - $start) / 1_000_000, 2);
            $database['version'] = $version?->version ?? null;
            $database['ok'] = true;
        } catch (\Throwable $e) {
            $database['error'] = $e->getMessage();
        }

        $redis = ['ok' => false, 'client' => (string) config('database.redis.client'), 'latency_ms' => null];
        try {
            $start = hrtime(true);
            $pong = Redis::connection()->ping();
            $redis['latency_ms'] = round((hrtime(true) - $start) / 1_000_000, 2);
            $redis['response'] = is_bool($pong) ? ($pong ? 'PONG' : 'false') : (string) $pong;
            $redis['ok'] = true;
        } catch (\Throwable $e) {
            $redis['error'] = $e->getMessage();
        }

        $cache = ['ok' => false, 'store' => (string) config('cache.default')];
        try {
            $key = 'health:'.bin2hex(random_bytes(5));
            Cache::put($key, 'ok', 10);
            $cache['ok'] = Cache::get($key) === 'ok';
            Cache::forget($key);
        } catch (\Throwable $e) {
            $cache['error'] = $e->getMessage();
        }

        $latestBackup = DatabaseBackup::query()->latest()->first();
        $schedulerHeartbeat = Cache::get('system:scheduler-heartbeat');
        $free = @disk_free_space(storage_path());
        $total = @disk_total_space(storage_path());

        return response()->json(['data' => [
            'overall' => $database['ok'] && $redis['ok'] && $cache['ok'],
            'database' => $database,
            'redis' => $redis,
            'cache' => $cache,
            'queue' => ['connection' => (string) config('queue.default')],
            'session' => ['driver' => (string) config('session.driver')],
            'scheduler' => ['last_heartbeat' => $schedulerHeartbeat, 'healthy' => is_string($schedulerHeartbeat) && now()->diffInMinutes(Carbon::parse($schedulerHeartbeat), true) <= 3],
            'storage' => ['free_bytes' => is_float($free) ? (int) $free : (is_int($free) ? $free : null), 'total_bytes' => is_float($total) ? (int) $total : (is_int($total) ? $total : null)],
            'backup' => $latestBackup ? ['status' => $latestBackup->status, 'completed_at' => $latestBackup->completed_at?->toIso8601String(), 'size_bytes' => (int) $latestBackup->size_bytes] : null,
            'runtime' => ['php' => PHP_VERSION, 'environment' => app()->environment(), 'debug' => (bool) config('app.debug')],
        ]]);
    }
}
