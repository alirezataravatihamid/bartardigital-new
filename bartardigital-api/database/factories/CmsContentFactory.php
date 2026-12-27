<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\ContentStatus;
use App\Enums\ContentVisibility;
use App\Models\CmsContent;
use App\Models\CmsContentType;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<CmsContent>
 */
final class CmsContentFactory extends Factory
{
    protected $model = CmsContent::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = fake()->sentence(6);

        return [
            'content_type_id' => CmsContentType::query()->firstOrCreate(
                ['key' => 'post'],
                [
                    'name' => 'نوشته',
                    'singular_label' => 'نوشته',
                    'plural_label' => 'نوشته‌ها',
                    'route_prefix' => 'blog',
                    'is_public' => true,
                    'is_hierarchical' => false,
                    'supports' => [
                        'title',
                        'editor',
                        'excerpt',
                        'thumbnail',
                        'comments',
                        'revisions',
                    ],
                ],
            )->id,
            'author_id' => User::factory(),
            'title' => $title,
            'slug' => Str::slug($title).'-'.Str::lower(Str::random(5)),
            'excerpt' => fake()->paragraph(),
            'content' => '<p>'.fake()->paragraphs(8, true).'</p>',
            'status' => ContentStatus::Published->value,
            'visibility' => ContentVisibility::Public->value,
            'comment_status' => 'open',
            'published_at' => now(),
        ];
    }

    public function draft(): static
    {
        return $this->state(fn (): array => [
            'status' => ContentStatus::Draft->value,
            'published_at' => null,
        ]);
    }
}
