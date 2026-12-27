<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\Version\AppVersionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MetaController extends Controller
{
    public function __construct(private AppVersionService $versions)
    {
    }

    public function version(): JsonResponse
    {
        return response()->json(['data' => ['api_version' => config('app.version', '2.1.0'), 'laravel' => app()->version(),
            'php' => PHP_VERSION]]);
    }

    public function app(Request $request, string $app, string $platform): JsonResponse
    {
        $current = (string) $request->query('current', '0.0.0');
        return response()->json(['data' => $this->versions->policy($app, $platform, $current)]);
    }
}
