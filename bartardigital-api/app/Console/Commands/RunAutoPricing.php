<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\Pricing\AutoPricingService;
use Illuminate\Console\Command;

final class RunAutoPricing extends Command
{
    protected $signature = 'pricing:auto-run';
    protected $description = 'Run due automatic pricing rules';
    public function handle(AutoPricingService $pricing): int
    {
        $result = $pricing->runDue();
        $this->line(json_encode($result, JSON_UNESCAPED_UNICODE));
        return self::SUCCESS;
    }
}
