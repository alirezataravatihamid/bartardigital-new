<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class WalletController extends Controller
{
    public function __construct(private WalletService $wallets) {}

    public function show(User $customer): JsonResponse
    {
        $wallet = $this->wallets->account($customer);
        return response()->json(['data' => [
            'account' => $wallet,
            'transactions' => $wallet->transactions()->latest()->paginate(50),
        ]]);
    }

    public function transact(Request $request, User $customer): JsonResponse
    {
        $data = $request->validate([
            'direction' => ['required', Rule::in(['credit','debit'])],
            'amount' => ['required','integer','min:1'],
            'type' => ['required', Rule::in(['admin_adjustment','gift','refund','manual'])],
            'description' => ['nullable','string','max:500'],
            'reference' => ['nullable','string','max:120'],
        ]);
        $transaction = $data['direction'] === 'credit'
            ? $this->wallets->credit($customer, (int) $data['amount'], $data['type'], $data['description'] ?? null, null, $data['reference'] ?? null)
            : $this->wallets->debit($customer, (int) $data['amount'], $data['type'], $data['description'] ?? null, null, $data['reference'] ?? null);
        return response()->json(['message' => 'تراکنش کیف پول ثبت شد.', 'data' => $transaction], 201);
    }

    public function updateStatus(Request $request, User $customer): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['active','locked'])]]);
        $wallet = $this->wallets->account($customer); $wallet->update($data);
        return response()->json(['data' => $wallet->fresh()]);
    }
}
