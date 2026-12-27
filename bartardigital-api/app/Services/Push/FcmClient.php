<?php

declare(strict_types=1);

namespace App\Services\Push;

use Google\Auth\Credentials\ServiceAccountCredentials;
use Illuminate\Http\Client\Factory as HttpFactory;
use RuntimeException;

final readonly class FcmClient
{
    private const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

    public function __construct(private HttpFactory $http) {}

    /**
     * @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    public function send(
        string $token,
        string $title,
        string $body,
        array $data = [],
    ): array {
        if (! (bool) config('services.firebase.enabled')) {
            return ['skipped' => true];
        }

        $projectId = (string) config('services.firebase.project_id');
        $credentialsPath = (string) config('services.firebase.credentials_path');

        $this->assertConfigured($projectId, $credentialsPath);

        $credentials = new ServiceAccountCredentials(
            [self::SCOPE],
            $credentialsPath,
        );
        $tokenPayload = $credentials->fetchAuthToken();
        $accessToken = $tokenPayload['access_token'] ?? null;

        if (! is_string($accessToken) || $accessToken === '') {
            throw new RuntimeException('Unable to obtain a Firebase access token.');
        }

        $response = $this->http
            ->withToken($accessToken)
            ->acceptJson()
            ->post(
                "https://fcm.googleapis.com/v1/projects/{$projectId}/messages:send",
                [
                    'message' => [
                        'token' => $token,
                        'notification' => [
                            'title' => $title,
                            'body' => $body,
                        ],
                        'data' => $this->stringifyData($data),
                    ],
                ],
            );

        $response->throw();

        return $response->json();
    }

    private function assertConfigured(string $projectId, string $credentialsPath): void
    {
        if ($projectId === '') {
            throw new RuntimeException('FIREBASE_PROJECT_ID is not configured.');
        }

        if ($credentialsPath === '' || ! is_file($credentialsPath)) {
            throw new RuntimeException('FIREBASE_CREDENTIALS_PATH is not configured or is unreadable.');
        }
    }

    /**
     * @param array<string, mixed> $data
     * @return array<string, string>
     */
    private function stringifyData(array $data): array
    {
        $payload = [];

        foreach ($data as $key => $value) {
            $payload[$key] = match (true) {
                $value === null => '',
                is_bool($value) => $value ? 'true' : 'false',
                is_scalar($value) => (string) $value,
                default => json_encode($value, JSON_THROW_ON_ERROR),
            };
        }

        return $payload;
    }
}
