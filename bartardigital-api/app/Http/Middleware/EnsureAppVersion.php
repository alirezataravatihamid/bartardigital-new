<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Services\Version\AppVersionService;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final readonly class EnsureAppVersion
{
    public function __construct(private AppVersionService $versions) {}

    /**
     * @param Closure(Request): Response $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->is('api/v1/heartbeat')) {
            return $next($request);
        }

        $app = $request->header('X-App-Name');
        $platform = $request->header('X-App-Platform');
        $version = $request->header('X-App-Version');

        if ($app === null || $platform === null || $version === null) {
            return $next($request);
        }

        $policy = $this->versions->policy($app, $platform, $version);

        if ($policy === null) {
            return $next($request);
        }

        if ($policy['maintenance']) {
            return new JsonResponse([
                'message' => $policy['message'] ?: 'سرویس موقتا در حال نگهداری است.',
                'code' => 'APP_MAINTENANCE',
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        if ($policy['force_update']) {
            return new JsonResponse([
                'message' => $policy['message'] ?: 'برای ادامه برنامه را به‌روزرسانی کنید.',
                'code' => 'APP_UPDATE_REQUIRED',
                'data' => $policy,
            ], Response::HTTP_UPGRADE_REQUIRED);
        }

        $response = $next($request);
        $response->headers->set(
            'X-Minimum-App-Version',
            $policy['minimum_version'],
        );
        $response->headers->set(
            'X-Latest-App-Version',
            $policy['latest_version'],
        );

        return $response;
    }
}
