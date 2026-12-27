<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use App\Models\WalletAccount;
use App\Models\WalletTransaction;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class WalletService
{
    public function account(User $user): WalletAccount
    {
        return WalletAccount::query()->firstOrCreate(['user_id' => $user->id], ['balance' => 0, 'blocked_balance' => 0, 'status' => 'active']);
    }

    public function credit(User $user, int $amount, string $type, ?string $description = null, ?Model $source = null, ?string $reference = null, array $meta = []): WalletTransaction
    {
        return $this->change($user, abs($amount), 'credit', $type, $description, $source, $reference, $meta);
    }

    public function debit(User $user, int $amount, string $type, ?string $description = null, ?Model $source = null, ?string $reference = null, array $meta = []): WalletTransaction
    {
        return $this->change($user, abs($amount), 'debit', $type, $description, $source, $reference, $meta);
    }

    private function change(User $user, int $amount, string $direction, string $type, ?string $description, ?Model $source, ?string $reference, array $meta): WalletTransaction
    {
        if ($amount <= 0) throw ValidationException::withMessages(['amount' => 'مبلغ تراکنش باید بیشتر از صفر باشد.']);
        return DB::transaction(function () use ($user, $amount, $direction, $type, $description, $source, $reference, $meta): WalletTransaction {
            $wallet = WalletAccount::query()->where('user_id', $user->id)->lockForUpdate()->first() ?? WalletAccount::query()->create(['user_id'=>$user->id,'balance'=>0,'blocked_balance'=>0,'status'=>'active']);
            if ($wallet->status !== 'active') throw ValidationException::withMessages(['wallet' => 'کیف پول این کاربر قفل است.']);
            $next = $direction === 'credit' ? (int) $wallet->balance + $amount : (int) $wallet->balance - $amount;
            if ($next < 0) throw ValidationException::withMessages(['wallet' => 'موجودی کیف پول کافی نیست.']);
            $wallet->update(['balance' => $next]);
            return WalletTransaction::query()->create([
                'wallet_account_id'=>$wallet->id,'user_id'=>$user->id,'direction'=>$direction,'type'=>$type,'amount'=>$amount,'balance_after'=>$next,'reference'=>$reference,
                'source_type'=>$source?->getMorphClass(),'source_id'=>$source?->getKey(),'description'=>$description,'meta'=>$meta,
            ]);
        });
    }
}
