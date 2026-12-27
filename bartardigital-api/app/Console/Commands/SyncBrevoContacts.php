<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\Setting;
use App\Services\Marketing\BrevoService;
use Illuminate\Console\Command;

final class SyncBrevoContacts extends Command
{
    protected $signature = 'marketing:sync-brevo {--limit=100}';
    protected $description = 'Synchronize pending local marketing contacts with Brevo';
    public function handle(BrevoService $brevo): int
    {
        $auto = Setting::query()->where('key', 'marketing.auto_sync')->first()?->value;
        if ($auto === false) return self::SUCCESS;
        $result = $brevo->syncPending((int) $this->option('limit'));
        $this->line(json_encode($result, JSON_UNESCAPED_UNICODE));
        return self::SUCCESS;
    }
}
