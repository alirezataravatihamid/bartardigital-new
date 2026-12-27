<?php

declare(strict_types=1);

namespace App\Data\Cms;

use App\Enums\ContentStatus;
use App\Enums\ContentVisibility;
use Illuminate\Support\Arr;

final readonly class ContentData
{
    /**
     * @param array<int, mixed>|null $blocks
     * @param list<string> $termTaxonomyIds
     * @param array<string, mixed> $seo
     * @param list<array{field_id: string, value: mixed}>|null $customFields
     */
    public function __construct(
        public string $contentTypeId,
        public string $title,
        public string $slug,
        public ?string $excerpt,
        public ?string $content,
        public ?array $blocks,
        public ContentStatus $status,
        public ContentVisibility $visibility,
        public ?string $parentId,
        public ?string $featuredMediaId,
        public ?string $workflowStateId,
        public ?string $password,
        public ?string $template,
        public string $commentStatus,
        public int $menuOrder,
        public bool $isSticky,
        public bool $allowIndexing,
        public ?string $scheduledFor,
        public ?string $publishedAt,
        public ?string $expiresAt,
        public array $termTaxonomyIds,
        public array $seo,
        public ?array $customFields,
        public ?int $lockVersion = null,
    ) {}

    /**
     * @param array<string, mixed> $data
     */
    public static function from(array $data): self
    {
        return new self(
            contentTypeId: $data['content_type_id'],
            title: $data['title'],
            slug: $data['slug'],
            excerpt: $data['excerpt'] ?? null,
            content: $data['content'] ?? null,
            blocks: $data['blocks'] ?? null,
            status: ContentStatus::from($data['status']),
            visibility: ContentVisibility::from($data['visibility'] ?? 'public'),
            parentId: $data['parent_id'] ?? null,
            featuredMediaId: $data['featured_media_id'] ?? null,
            workflowStateId: $data['workflow_state_id'] ?? null,
            password: $data['password'] ?? null,
            template: $data['template'] ?? null,
            commentStatus: $data['comment_status'] ?? 'open',
            menuOrder: (int) ($data['menu_order'] ?? 0),
            isSticky: (bool) ($data['is_sticky'] ?? false),
            allowIndexing: (bool) ($data['allow_indexing'] ?? true),
            scheduledFor: $data['scheduled_for'] ?? null,
            publishedAt: $data['published_at'] ?? null,
            expiresAt: $data['expires_at'] ?? null,
            termTaxonomyIds: $data['term_taxonomy_ids'] ?? [],
            seo: Arr::get($data, 'seo', []),
            customFields: array_key_exists('custom_fields', $data)
                ? $data['custom_fields']
                : null,
            lockVersion: $data['lock_version'] ?? null,
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function contentAttributes(string $authorId): array
    {
        return [
            'content_type_id' => $this->contentTypeId,
            'author_id' => $authorId,
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'content' => $this->content,
            'blocks' => $this->blocks,
            'status' => $this->status->value,
            'visibility' => $this->visibility->value,
            'parent_id' => $this->parentId,
            'featured_media_id' => $this->featuredMediaId,
            'workflow_state_id' => $this->workflowStateId,
            'password' => $this->password,
            'template' => $this->template,
            'comment_status' => $this->commentStatus,
            'menu_order' => $this->menuOrder,
            'is_sticky' => $this->isSticky,
            'allow_indexing' => $this->allowIndexing,
            'scheduled_for' => $this->scheduledFor,
            'published_at' => $this->publishedAt,
            'expires_at' => $this->expiresAt,
        ];
    }
}
