<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\Accounting\AccountingLedgerService;
use Illuminate\Console\Command;

final class SyncAccountingLedger extends Command
{
    protected $signature = 'accounting:sync {--limit=500}';
    protected $description = 'ثبت سفارش‌های پرداخت‌شده جدید در دفتر حسابداری دوبل';

    public function handle(AccountingLedgerService $ledger): int
    {
        $result = $ledger->syncPaidOrders((int) $this->option('limit'));
        $this->info("created={$result['created']} skipped={$result['skipped']}");
        return self::SUCCESS;
    }
}
