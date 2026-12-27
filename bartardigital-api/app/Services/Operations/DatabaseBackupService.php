<?php

declare(strict_types=1);

namespace App\Services\Operations;

use App\Models\DatabaseBackup;
use App\Models\Setting;
use Illuminate\Support\Facades\File;
use RuntimeException;

final class DatabaseBackupService
{
    public function create(string $source = 'manual'): DatabaseBackup
    {
        $directory = storage_path('app/private/backups');
        File::ensureDirectoryExists($directory);
        $name = 'bartardigital-'.now()->format('Ymd-His').'.sql';
        $backup = DatabaseBackup::query()->create([
            'name' => $name,
            'status' => 'running',
            'started_at' => now(),
            'metadata' => ['source' => $source],
        ]);

        try {
            if ((string) config('database.default') !== 'mysql') {
                throw new RuntimeException('پشتیبان‌گیری خودکار در این نسخه برای MySQL/MariaDB فعال است.');
            }

            $connection = config('database.connections.mysql');
            $target = $directory.DIRECTORY_SEPARATOR.$name;
            $command = [
                (string) config('database.mysqldump_path', 'mysqldump'),
                '--single-transaction', '--quick', '--routines', '--triggers', '--events', '--hex-blob',
                '--default-character-set=utf8mb4',
                '-h', (string) ($connection['host'] ?? '127.0.0.1'),
                '-P', (string) ($connection['port'] ?? '3306'),
                '-u', (string) ($connection['username'] ?? ''),
            ];
            $command[] = (string) ($connection['database'] ?? '');

            $descriptor = [1 => ['file', $target, 'wb'], 2 => ['pipe', 'w']];
            $processEnv = getenv();
            if (! is_array($processEnv)) $processEnv = [];
            if (! empty($connection['password'])) $processEnv['MYSQL_PWD'] = (string) $connection['password'];
            $process = proc_open($command, $descriptor, $pipes, base_path(), $processEnv);
            if (! is_resource($process)) throw new RuntimeException('اجرای mysqldump ممکن نشد.');
            $error = stream_get_contents($pipes[2]);
            fclose($pipes[2]);
            $exit = proc_close($process);
            if ($exit !== 0 || ! File::exists($target) || File::size($target) === 0) {
                @unlink($target);
                throw new RuntimeException(trim((string) $error) ?: 'mysqldump با خطا پایان یافت.');
            }

            $finalPath = $target;
            if ((bool) $this->setting('backup.compress', true) && function_exists('gzopen')) {
                $gzPath = $target.'.gz';
                $input = fopen($target, 'rb');
                $output = gzopen($gzPath, 'wb9');
                if ($input && $output) {
                    while (! feof($input)) gzwrite($output, (string) fread($input, 1024 * 1024));
                    fclose($input); gzclose($output); @unlink($target);
                    $finalPath = $gzPath; $name .= '.gz';
                }
            }

            $backup->update([
                'name' => $name,
                'path' => $finalPath,
                'size_bytes' => File::size($finalPath),
                'checksum' => hash_file('sha256', $finalPath) ?: null,
                'status' => 'completed',
                'completed_at' => now(),
            ]);
            $this->prune();
        } catch (\Throwable $e) {
            $backup->update(['status' => 'failed', 'error_message' => $e->getMessage(), 'completed_at' => now()]);
        }

        return $backup->fresh();
    }

    public function scheduledDue(): bool
    {
        if (! (bool) $this->setting('backup.enabled', true)) return false;
        $hours = max(1, (int) $this->setting('backup.interval_hours', 12));
        $last = DatabaseBackup::query()->where('status', 'completed')->latest('completed_at')->first();
        return ! $last || ! $last->completed_at || $last->completed_at->lte(now()->subHours($hours));
    }

    public function delete(DatabaseBackup $backup): void
    {
        if ($backup->path && $this->isSafeBackupPath($backup->path) && File::exists($backup->path)) File::delete($backup->path);
        $backup->delete();
    }

    public function safePath(DatabaseBackup $backup): string
    {
        if (! $backup->path || ! $this->isSafeBackupPath($backup->path) || ! File::exists($backup->path)) {
            throw new RuntimeException('فایل بکاپ در دسترس نیست.');
        }
        return $backup->path;
    }

    public function prune(): void
    {
        $keep = max(1, (int) $this->setting('backup.retention_count', 14));
        DatabaseBackup::query()->where('status', 'completed')->latest('completed_at')->skip($keep)->take(1000)->get()->each(fn (DatabaseBackup $backup) => $this->delete($backup));
    }

    private function isSafeBackupPath(string $path): bool
    {
        $base = realpath(storage_path('app/private/backups'));
        $dir = realpath(dirname($path));
        return $base !== false && $dir !== false && ($dir === $base || str_starts_with($dir, $base.DIRECTORY_SEPARATOR));
    }

    private function setting(string $key, mixed $default): mixed
    {
        return Setting::query()->where('key', $key)->first()?->value ?? $default;
    }
}
