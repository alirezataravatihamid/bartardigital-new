<?php

declare(strict_types=1);

$apiRoot = dirname(__DIR__).'/bartardigital-api';
require $apiRoot.'/vendor/autoload.php';

function fail(string $message): never
{
    fwrite(STDERR, '[ERROR] '.$message.PHP_EOL);
    exit(1);
}

if (is_file($apiRoot.'/bootstrap/cache/config.php')) {
    fail('Clear the Laravel configuration cache before running database tests.');
}
if (! is_file($apiRoot.'/.env.testing')) {
    fail('Create bartardigital-api/.env.testing from .env.testing.example with a separate test database.');
}
$values = Dotenv\Dotenv::parse((string) file_get_contents($apiRoot.'/.env.testing'));
$environment = static function (string $name, string $fallback = '') use ($values): string {
    $external = getenv($name);
    return $external !== false ? $external : ($values[$name] ?? $fallback);
};
if ($environment('DB_URL') !== '') {
    fail('Use explicit test database settings instead of DB_URL for this verification script.');
}
$driver = $environment('DB_CONNECTION');
$database = $environment('DB_DATABASE');
if ($driver === 'sqlite' && $database === ':memory:') {
    echo 'Isolated in-memory test database selected.'.PHP_EOL;
    exit(0);
}
if ($driver !== 'mysql' || ! preg_match('/^[a-zA-Z0-9_]+_test$/', $database)) {
    fail('The verification database must use MySQL and a name ending in _test.');
}
echo 'Dedicated test database configuration verified.'.PHP_EOL;
