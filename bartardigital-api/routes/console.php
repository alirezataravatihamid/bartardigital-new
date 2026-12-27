<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Cache;

Schedule::command('cms:publish-scheduled')
    ->everyMinute()
    ->withoutOverlapping();

Schedule::command('notifications:dispatch-scheduled')
    ->everyMinute()
    ->withoutOverlapping();

Schedule::command('queue:prune-batches --hours=48')->daily();
Schedule::command('sanctum:prune-expired --hours=24')->daily();

Schedule::command('pricing:auto-run')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('accounting:sync --limit=500')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('system:backup-database --scheduled')->everyFifteenMinutes()->withoutOverlapping();
Schedule::command('marketing:sync-brevo --limit=100')->everyTenMinutes()->withoutOverlapping();

Schedule::call(fn () => Cache::put('system:scheduler-heartbeat', now()->toIso8601String(), now()->addMinutes(5)))
    ->name('system-scheduler-heartbeat')
    ->everyMinute()
    ->withoutOverlapping();
