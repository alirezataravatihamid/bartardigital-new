<?php

declare(strict_types=1);

return [
    'otp' => [
        'endpoint' => env('OTP_SMS_ENDPOINT'),
        'token' => env('OTP_SMS_TOKEN'),
    ],
    'firebase' => [
        'enabled' => (bool) env('FIREBASE_ENABLED', false),
        'project_id' => env('FIREBASE_PROJECT_ID'),
        'credentials_path' => env('FIREBASE_CREDENTIALS_PATH'),
    ],
];
