<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\CmsContent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

final class PublicBlogTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function only_published_public_posts_are_listed(): void
    {
        CmsContent::factory()->create([
            'slug' => 'published-post',
        ]);
        CmsContent::factory()->draft()->create([
            'slug' => 'draft-post',
        ]);

        $this->getJson('/api/v1/blog/posts')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.slug', 'published-post');
    }
    #[Test]
    public function published_post_can_be_opened_by_slug(): void
    {
        $post = CmsContent::factory()->create([
            'slug' => 'professional-buying-guide',
            'title' => 'راهنمای خرید حرفه‌ای',
        ]);

        $this->getJson('/api/v1/blog/'.$post->slug)
            ->assertOk()
            ->assertJsonPath('data.id', $post->id)
            ->assertJsonPath('data.slug', $post->slug);
    }

    #[Test]
    public function published_post_with_persian_slug_can_be_opened(): void
    {
        $post = CmsContent::factory()->create([
            'slug' => 'راهنمای-خرید-گوشی',
            'title' => 'راهنمای خرید گوشی',
        ]);

        $this->getJson('/api/v1/blog/'.rawurlencode($post->slug))
            ->assertOk()
            ->assertJsonPath('data.id', $post->id)
            ->assertJsonPath('data.slug', $post->slug);
    }

}
