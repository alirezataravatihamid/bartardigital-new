<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

final class AddApiHeaders
{
    /**
     * @param Closure(Request): Response $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $requestId = $request->header('X-Request-ID')
            ?: Str::uuid()->toString();

        $response = $next($request);
        $response->headers->set('X-Request-ID', $requestId);
        $response->headers->set(
            'X-BartarDigital-API-Version',
            (string) config('app.version', '2.1.0'),
        );

        return $response;
    }
}
