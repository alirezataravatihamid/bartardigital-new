<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\NotificationCampaign;
use App\Services\Notification\CampaignService;
use Illuminate\Console\Command;

final class DispatchScheduledNotificationCampaigns extends Command
{
    protected $signature = 'notifications:dispatch-scheduled';

    protected $description = 'Queue notification campaigns whose scheduled time has arrived.';

    public function handle(CampaignService $campaigns): int
    {
        NotificationCampaign::query()
            ->where('status', 'scheduled')
            ->whereNotNull('scheduled_at')
            ->where('scheduled_at', '<=', now())
            ->eachById(function (NotificationCampaign $campaign) use ($campaigns): void {
                $campaigns->dispatch($campaign);
            });

        return self::SUCCESS;
    }
}
