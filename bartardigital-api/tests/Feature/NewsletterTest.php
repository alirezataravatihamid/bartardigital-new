<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

final class NewsletterTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function visitor_can_request_newsletter_subscription(): void
    {
        $this->postJson('/api/v1/newsletter/subscribe', [
            'email' => 'reader@example.com',
            'name' => 'Reader',
        ])->assertAccepted();

        self::assertDatabaseHas('cms_newsletter_subscribers', [
            'email' => 'reader@example.com',
            'status' => 'pending',
        ]);
    }
}
