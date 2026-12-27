<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Services\Version\AppVersionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class HeartbeatController extends Controller
{
    public function __construct(private AppVersionService $versions) {}

    public function __invoke(Request $request): JsonResponse
    {
        $authorization = trim((string) $request->header('Authorization'));
        $hasToken = str_starts_with(strtolower($authorization), 'bearer ');
        $user = $hasToken ? $request->user('sanctum') : null;
        $cartToken = trim((string) $request->header('X-Cart-Token'));

        $cart = null;
        if ($user) {
            $cart = Cart::query()->where('user_id', $user->id)->withSum('items as items_count', 'quantity')->first();
        } elseif ($cartToken !== '') {
            $cart = Cart::query()->where('session_key', $cartToken)->whereNull('user_id')->withSum('items as items_count', 'quantity')->first();
        }

        $app = (string) ($request->header('X-App-Name') ?: 'storefront');
        $platform = (string) ($request->header('X-App-Platform') ?: 'web');
        $current = (string) ($request->header('X-App-Version') ?: '0.0.0');
        $policy = $this->versions->policy($app, $platform, $current);
        $latest = (string) ($policy['latest_version'] ?? config('app.version', '2.1.0'));

        return response()->json([
            'data' => [
                'server_time' => now()->toIso8601String(),
                'auth' => [
                    'has_token' => $hasToken,
                    'token_valid' => $hasToken ? $user !== null : null,
                    'authenticated' => $user !== null,
                    'user' => $user ? [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'mobile' => $user->mobile,
                    ] : null,
                ],
                'cart' => [
                    'token' => $cart?->session_key ?: ($cartToken !== '' ? $cartToken : null),
                    'items_count' => (int) ($cart?->items_count ?? 0),
                ],
                'version' => [
                    'current' => $current,
                    'latest_version' => $latest,
                    'minimum_version' => (string) ($policy['minimum_version'] ?? $latest),
                    'update_available' => (bool) ($policy['update_available'] ?? version_compare($current, $latest, '<')),
                    'force_update' => (bool) ($policy['force_update'] ?? false),
                    'maintenance' => (bool) ($policy['maintenance'] ?? false),
                    'message' => $policy['message'] ?? null,
                ],
            ],
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }
}
