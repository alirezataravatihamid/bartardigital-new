<?php

declare(strict_types=1);

return [
    'name' => env('APP_NAME', 'BartarDigital'),
    'env' => env('APP_ENV', 'production'),
    'debug' => (bool) env('APP_DEBUG', false),
    'url' => env('APP_URL', 'http://localhost'),
    'version' => env('APP_VERSION', '2.1.0'),
    'storefront_url' => env('STOREFRONT_URL', 'http://localhost:3000'),
    'timezone' => env('APP_TIMEZONE', 'UTC'),
    'locale' => 'fa',
    'fallback_locale' => 'en',
    'faker_locale' => 'fa_IR',
    'cipher' => 'AES-256-CBC',
    'key' => env('APP_KEY'),
    'previous_keys' => array_filter(
        explode(',', (string) env('APP_PREVIOUS_KEYS', '')),
    ),
    'maintenance' => [
        'driver' => env('APP_MAINTENANCE_DRIVER', 'file'),
        'store' => env('APP_MAINTENANCE_STORE', 'database'),
    ],
];
