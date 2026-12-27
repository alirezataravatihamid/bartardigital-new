<?php

declare(strict_types=1);

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    public function createApplication(): Application
    {
        $app = parent::createApplication();
        $driver = (string) $app['config']->get('database.default');
        $connection = $app['config']->get('database.connections.'.$driver, []);
        $database = (string) ($connection['database'] ?? '');
        $isolated = $driver === 'sqlite' && $database === ':memory:';
        $dedicated = $driver === 'mysql' && preg_match('/^[a-zA-Z0-9_]+_test$/', $database);
        if (! $app->environment('testing') || (! $isolated && ! $dedicated) || ! empty($connection['url'])) {
            throw new RuntimeException('Database tests require SQLite :memory: or a dedicated MySQL database ending in _test. Clear the config cache and check .env.testing.');
        }

        return $app;
    }
}
