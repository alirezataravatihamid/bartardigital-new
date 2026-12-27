<?php

declare(strict_types=1);

namespace Tests\Architecture;

use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;

final class MigrationArchitectureTest extends TestCase
{
    #[Test]
    public function new_migrations_touch_one_table_and_released_multi_table_migrations_are_unchanged(): void
    {
        $root = dirname(__DIR__, 2);
        $legacy = json_decode((string) file_get_contents(__DIR__.'/v14-baseline.json'), true, flags: JSON_THROW_ON_ERROR)['migrations'];

        self::assertSame(
            [],
            $this->unexpectedMigrationFiles($root.'/app'),
            'Migration files must live in database/migrations.',
        );

        foreach (glob($root.'/database/migrations/*.php') ?: [] as $file) {
            $source = (string) file_get_contents($file);
            preg_match_all(
                "/Schema::(?:create|table)\\('([^']+)'/",
                $source,
                $matches,
            );

            $tables = array_unique($matches[1]);

            if (isset($legacy[basename($file)])) {
                self::assertSame($legacy[basename($file)]['sha256'], hash_file('sha256', $file), basename($file).' is a released migration; use a new migration to change its schema.');

                continue;
            }

            self::assertLessThanOrEqual(
                1,
                count($tables),
                basename($file).' touches more than one table.',
            );
        }
    }

    /**
     * @return list<string>
     */
    private function unexpectedMigrationFiles(string $directory): array
    {
        $unexpected = [];
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($directory),
        );

        foreach ($iterator as $file) {
            if (! $file instanceof SplFileInfo || ! $file->isFile()) {
                continue;
            }

            if (str_contains(strtolower($file->getPathname()), 'migration')) {
                $unexpected[] = $file->getPathname();
            }
        }

        return $unexpected;
    }
}
