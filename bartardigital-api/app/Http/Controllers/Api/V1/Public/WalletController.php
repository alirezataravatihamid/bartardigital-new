<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class WalletController extends Controller
{
    public function __construct(private readonly WalletService $wallets) {}

    public function show(Request $request): JsonResponse
    {
        $wallet = $this->wallets->account($request->user());

        return response()->json([
            'data' => [
                'account' => [
                    'balance' => (int) $wallet->balance,
                    'blocked_balance' => (int) $wallet->blocked_balance,
                    'status' => $wallet->status,
                ],
                'transactions' => [
                    'data' => $wallet->transactions()->latest()->limit(100)->get(),
                ],
            ],
        ]);
    }
}
