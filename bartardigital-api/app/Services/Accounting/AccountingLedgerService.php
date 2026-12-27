<?php

declare(strict_types=1);

namespace App\Services\Accounting;

use App\Models\AccountingAccount;
use App\Models\AccountingJournalEntry;
use App\Models\Order;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class AccountingLedgerService
{
    public function syncPaidOrders(int $limit = 500): array
    {
        $limit = min(2000, max(1, $limit));
        $syncedIds = AccountingJournalEntry::query()->select('source_id')->where('source_type', 'order_payment')->whereNotNull('source_id');
        $orders = Order::query()->with('items')->where('payment_status', 'paid')->whereNotIn('id', $syncedIds)
            ->orderBy('paid_at')->orderBy('created_at')->limit($limit)->get();
        $created = 0; $skipped = 0;
        foreach ($orders as $order) {
            $this->postOrder($order); $created++;
        }
        return ['created' => $created, 'skipped' => $skipped];
    }

    public function postOrder(Order $order): AccountingJournalEntry
    {
        if ($order->payment_status !== 'paid') throw ValidationException::withMessages(['order' => 'فقط سفارش پرداخت‌شده قابل ثبت در دفتر است.']);
        return DB::transaction(function () use ($order): AccountingJournalEntry {
            $existing = AccountingJournalEntry::query()->where('source_type', 'order_payment')->where('source_id', $order->id)->lockForUpdate()->first();
            if ($existing) return $existing->load('lines.account');
            $accounts = $this->systemAccounts(['cash','wallet_clearing','inventory','product_sales','shipping_revenue','cogs','discount_expense']);
            $entry = AccountingJournalEntry::query()->create([
                'entry_no' => $this->nextEntryNo(), 'entry_date' => ($order->paid_at ?? $order->created_at)->toDateString(),
                'description' => 'ثبت خودکار فروش سفارش '.$order->number, 'reference' => $order->number,
                'source_type' => 'order_payment', 'source_id' => $order->id, 'status' => 'posted', 'posted_at' => now(),
            ]);
            $lines = [];
            $this->push($lines, $accounts['cash']->id, (int)$order->grand_total, 0, 'وجه دریافت‌شده از درگاه/پرداخت');
            $this->push($lines, $accounts['wallet_clearing']->id, (int)$order->wallet_total, 0, 'مصرف کیف پول مشتری');
            $this->push($lines, $accounts['discount_expense']->id, (int)$order->discount_total, 0, 'تخفیف سفارش');
            $this->push($lines, $accounts['product_sales']->id, 0, (int)$order->subtotal, 'فروش کالا و گارانتی');
            $this->push($lines, $accounts['shipping_revenue']->id, 0, (int)$order->shipping_total, 'درآمد ارسال');
            $trackedCost = (int)$order->items->sum(fn ($item) => $item->cost_unit_price === null ? 0 : ((int)$item->cost_unit_price * (int)$item->quantity));
            if ($trackedCost > 0) {
                $this->push($lines, $accounts['cogs']->id, $trackedCost, 0, 'بهای تمام‌شده رهگیری‌شده');
                $this->push($lines, $accounts['inventory']->id, 0, $trackedCost, 'خروج بهای کالا از موجودی');
            }
            $this->assertBalanced($lines);
            $entry->lines()->createMany($lines);
            return $entry->load('lines.account');
        });
    }

    public function manual(array $data, ?string $userId): AccountingJournalEntry
    {
        $lines = collect($data['lines'] ?? [])->map(fn ($line) => [
            'account_id' => (string)$line['account_id'], 'description' => $line['description'] ?? null,
            'debit' => (int)($line['debit'] ?? 0), 'credit' => (int)($line['credit'] ?? 0),
        ])->all();
        $this->assertBalanced($lines);
        return DB::transaction(function () use ($data, $userId, $lines): AccountingJournalEntry {
            $entry = AccountingJournalEntry::query()->create([
                'entry_no' => $this->nextEntryNo(), 'entry_date' => $data['entry_date'], 'description' => $data['description'],
                'reference' => $data['reference'] ?? null, 'status' => 'posted', 'created_by' => $userId, 'posted_at' => now(),
            ]);
            $entry->lines()->createMany($lines);
            return $entry->load('lines.account');
        });
    }

    public function summary(?string $from, ?string $to): array
    {
        $accounts = AccountingAccount::query()->where('is_active', true)->orderBy('code')->get();
        $rows = DB::table('accounting_journal_lines as l')->join('accounting_journal_entries as e','e.id','=','l.journal_entry_id')
            ->selectRaw('l.account_id, SUM(l.debit) debit, SUM(l.credit) credit')->where('e.status','posted')
            ->when($from, fn ($q) => $q->whereDate('e.entry_date','>=',$from))->when($to, fn ($q) => $q->whereDate('e.entry_date','<=',$to))
            ->groupBy('l.account_id')->get()->keyBy('account_id');
        $trial = $accounts->map(function ($account) use ($rows): array {
            $row=$rows->get($account->id); $debit=(int)($row->debit??0); $credit=(int)($row->credit??0);
            return ['id'=>$account->id,'code'=>$account->code,'name'=>$account->name,'type'=>$account->type,'debit'=>$debit,'credit'=>$credit,'balance'=>$account->normal_balance==='credit'?$credit-$debit:$debit-$credit];
        })->values();
        $revenue=(int)$trial->where('type','revenue')->sum('balance'); $expense=(int)$trial->where('type','expense')->sum('balance');
        $assets=(int)$trial->where('type','asset')->sum('balance'); $liabilities=(int)$trial->where('type','liability')->sum('balance'); $equity=(int)$trial->where('type','equity')->sum('balance');
        $totalDebit=(int)$trial->sum('debit'); $totalCredit=(int)$trial->sum('credit');
        return [
            'from'=>$from,'to'=>$to,'trial_balance'=>$trial,'total_debit'=>$totalDebit,'total_credit'=>$totalCredit,
            'is_balanced'=>$totalDebit===$totalCredit,'profit_loss'=>['revenue'=>$revenue,'expense'=>$expense,'net_profit'=>$revenue-$expense],
            'balance_sheet'=>['assets'=>$assets,'liabilities'=>$liabilities,'equity'=>$equity,'current_result'=>$revenue-$expense],
            'entries_count'=>AccountingJournalEntry::query()->where('status','posted')->when($from,fn($q)=>$q->whereDate('entry_date','>=',$from))->when($to,fn($q)=>$q->whereDate('entry_date','<=',$to))->count(),
        ];
    }

    private function systemAccounts(array $keys): Collection
    {
        $rows = AccountingAccount::query()->whereIn('system_key',$keys)->get()->keyBy('system_key');
        foreach ($keys as $key) if (! $rows->has($key)) throw ValidationException::withMessages(['accounting' => 'سرفصل سیستمی حسابداری ناقص است: '.$key]);
        return $rows;
    }

    private function push(array &$lines, string $accountId, int $debit, int $credit, string $description): void
    {
        if ($debit <= 0 && $credit <= 0) return;
        $lines[]=['account_id'=>$accountId,'debit'=>max(0,$debit),'credit'=>max(0,$credit),'description'=>$description];
    }

    private function assertBalanced(array $lines): void
    {
        if (count($lines) < 2) throw ValidationException::withMessages(['lines' => 'سند حسابداری حداقل به دو ردیف نیاز دارد.']);
        $debit=0; $credit=0;
        foreach ($lines as $i=>$line) {
            $d=(int)($line['debit']??0); $c=(int)($line['credit']??0);
            if (($d>0 && $c>0) || ($d<=0 && $c<=0)) throw ValidationException::withMessages(["lines.$i" => 'هر ردیف باید فقط بدهکار یا فقط بستانکار باشد.']);
            $debit+=$d; $credit+=$c;
        }
        if ($debit !== $credit) throw ValidationException::withMessages(['lines' => 'سند تراز نیست. جمع بدهکار و بستانکار باید برابر باشد.']);
    }

    private function nextEntryNo(): string
    {
        do { $no='JV-'.now()->format('ymd-His').'-'.strtoupper(bin2hex(random_bytes(2))); }
        while (AccountingJournalEntry::query()->where('entry_no',$no)->exists());
        return $no;
    }
}
