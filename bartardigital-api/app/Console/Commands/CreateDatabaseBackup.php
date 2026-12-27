<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\Operations\DatabaseBackupService;
use Illuminate\Console\Command;

final class CreateDatabaseBackup extends Command
{
    protected $signature = 'system:backup-database {--scheduled : Run only when the configured interval is due}';
    protected $description = 'Create a safe MySQL/MariaDB database backup';

    public function handle(DatabaseBackupService $backups): int
    {
        if ($this->option('scheduled') && ! $backups->scheduledDue()) return self::SUCCESS;
        $backup = $backups->create($this->option('scheduled') ? 'scheduler' : 'cli');
        $this->line($backup->status === 'completed' ? 'Backup created: '.$backup->name : 'Backup failed: '.$backup->error_message);
        return $backup->status === 'completed' ? self::SUCCESS : self::FAILURE;
    }
}
