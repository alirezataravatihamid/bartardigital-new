<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\ContentStatus;
use App\Models\CmsContent;
use Illuminate\Console\Command;

final class PublishScheduledContent extends Command
{
    protected $signature = 'cms:publish-scheduled';

    protected $description = 'Publish CMS content whose scheduled time has arrived.';

    public function handle(): int
    {
        $publishedCount = CmsContent::query()
            ->where('status', ContentStatus::Scheduled->value)
            ->whereNotNull('scheduled_for')
            ->where('scheduled_for', '<=', now())
            ->update([
                'status' => ContentStatus::Published->value,
                'published_at' => now(),
                'scheduled_for' => null,
            ]);

        $this->info("Published {$publishedCount} scheduled content item(s).");

        return self::SUCCESS;
    }
}
