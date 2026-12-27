<?php

declare(strict_types=1);

namespace Tests\Architecture;

use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;

final class ControllerArchitectureTest extends TestCase
{
    #[Test]
    public function controllers_do_not_introduce_data_access_beyond_the_v14_baseline(): void
    {
        $root = dirname(__DIR__, 2);
        $baseline = json_decode((string) file_get_contents(__DIR__.'/v14-baseline.json'), true, flags: JSON_THROW_ON_ERROR)['controllers'];
        $patterns = ['database_facades' => '/\\bDB::/', 'transactions' => '/->transaction\\(/', 'model_queries' => '/\\b[A-Z][A-Za-z0-9_]*::query\\s*\\(/'];
        $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root.'/app/Http/Controllers'));
        foreach ($iterator as $file) {
            if (! $file instanceof SplFileInfo || ! $file->isFile() || $file->getExtension() !== 'php') {
                continue;
            }
            $path = str_replace('\\', '/', substr($file->getPathname(), strlen($root) + 1));
            $source = (string) file_get_contents($file->getPathname());
            foreach ($patterns as $kind => $pattern) {
                self::assertLessThanOrEqual($baseline[$path][$kind] ?? 0, preg_match_all($pattern, $source), $path.' adds '.$kind.'; move the new operation into its query or service.');
            }
        }
    }
}
