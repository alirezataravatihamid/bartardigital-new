<?php

declare(strict_types=1);

namespace Tests\Architecture;

use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;

final class MySqlCompatibilityTest extends TestCase
{
    #[Test]
    public function application_has_no_postgresql_specific_tokens(): void
    {
        $root = dirname(__DIR__, 2);
        $forbiddenTokens = [
            'jsonb',
            'ILIKE',
            'pdo_pgsql',
            'search_path',
            'RETURNING *',
        ];

        foreach (['app', 'database', 'config'] as $folder) {
            foreach ($this->filesIn($root.'/'.$folder) as $file) {
                $source = (string) file_get_contents($file->getPathname());

                foreach ($forbiddenTokens as $token) {
                    self::assertStringNotContainsString(
                        $token,
                        $source,
                        $file->getPathname(),
                    );
                }
            }
        }
    }

    /**
     * @return iterable<SplFileInfo>
     */
    private function filesIn(string $directory): iterable
    {
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($directory),
        );

        foreach ($iterator as $file) {
            if ($file instanceof SplFileInfo && $file->isFile()) {
                yield $file;
            }
        }
    }
}
