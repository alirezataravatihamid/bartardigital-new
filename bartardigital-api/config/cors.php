<?php

declare(strict_types=1);

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_filter([
        env('STOREFRONT_URL', 'http://localhost:3000'),
        env('ADMIN_URL', 'http://localhost:3001'),
        env('SELLER_URL', 'http://localhost:3002'),
    ])),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [
        'X-BartarDigital-API-Version',
        'X-Request-ID',
        'X-Minimum-App-Version',
        'X-Latest-App-Version',
    ],
    'max_age' => 600,
    'supports_credentials' => true,
];
