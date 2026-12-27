<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\CmsContentType;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

final class CmsContentTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function authorized_editor_can_create_content_with_seo(): void
    {
        $user = User::factory()->create();
        $permission = Permission::query()->create([
            'name' => 'Manage CMS',
            'slug' => 'cms.content.manage',
            'group' => 'cms',
        ]);
        $user->directPermissions()->attach($permission);

        $contentType = CmsContentType::query()->create([
            'name' => 'نوشته',
            'key' => 'post',
            'singular_label' => 'نوشته',
            'plural_label' => 'نوشته‌ها',
            'route_prefix' => 'blog',
            'is_public' => true,
            'is_hierarchical' => false,
            'supports' => ['title', 'editor'],
        ]);

        $payload = [
            'content_type_id' => $contentType->id,
            'title' => 'راهنمای خرید موبایل',
            'slug' => 'mobile-buying-guide',
            'content' => '<p>'.str_repeat('محتوای راهنمای خرید موبایل ', 100).'</p>',
            'status' => 'draft',
            'visibility' => 'public',
            'comment_status' => 'open',
            'term_taxonomy_ids' => [],
            'seo' => [
                'meta_title' => 'راهنمای خرید موبایل از برتر دیجیتال',
                'meta_description' => str_repeat(
                    'راهنمای کامل خرید موبایل و انتخاب بهترین گوشی. ',
                    3,
                ),
                'focus_keyphrase' => 'راهنمای خرید موبایل',
            ],
        ];

        $this->actingAs($user)
            ->postJson('/api/v1/admin/contents', $payload)
            ->assertCreated()
            ->assertJsonPath('data.title', 'راهنمای خرید موبایل');

        self::assertDatabaseHas('cms_contents', [
            'slug' => 'mobile-buying-guide',
        ]);
        self::assertDatabaseCount('cms_content_revisions', 1);
        self::assertDatabaseCount('seo_meta', 1);
    }

    #[Test]
    public function user_without_permission_cannot_create_content(): void
    {
        $user = User::factory()->create();
        $contentType = CmsContentType::query()->create([
            'name' => 'نوشته',
            'key' => 'post',
            'singular_label' => 'نوشته',
            'plural_label' => 'نوشته‌ها',
            'route_prefix' => 'blog',
            'is_public' => true,
            'is_hierarchical' => false,
            'supports' => ['title', 'editor'],
        ]);

        $this->actingAs($user)
            ->postJson('/api/v1/admin/contents', [
                'content_type_id' => $contentType->id,
                'title' => 'محتوای غیرمجاز',
                'slug' => 'unauthorized-content',
                'status' => 'draft',
            ])
            ->assertForbidden();
    }
}
