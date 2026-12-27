<?php

declare(strict_types=1);

namespace App\Http\Resources;

use BackedEnum;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class CmsContentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->whenLoaded('type', fn (): array => [
                'id' => $this->type->id,
                'key' => $this->type->key,
                'name' => $this->type->name,
            ]),
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'content' => $this->content,
            'blocks' => $this->blocks,
            'status' => $this->enumValue($this->status),
            'visibility' => $this->enumValue($this->visibility),
            'comment_status' => $this->comment_status,
            'lock_version' => $this->lock_version,
            'published_at' => $this->published_at?->toIso8601String(),
            'reading_time_minutes' => $this->readingTime((string) $this->content),
            'views_count' => $this->whenCounted('views'),
            'likes_count' => $this->whenCounted('likes'),
            'scheduled_for' => $this->scheduled_for?->toIso8601String(),
            'author' => $this->whenLoaded('author', fn (): array => [
                'id' => $this->author->id,
                'name' => $this->author->name,
                'avatar_path' => $this->author->avatar_path,
                'editorial_title' => $this->author->editorial_title,
                'editorial_bio' => $this->author->editorial_bio,
            ]),
            'last_editor' => $this->whenLoaded('latestRevision', function (): ?array {
                $editor = $this->latestRevision?->creator;
                return $editor ? [
                    'id' => $editor->id,
                    'name' => $editor->name,
                    'avatar_path' => $editor->avatar_path,
                    'editorial_title' => $editor->editorial_title,
                    'editorial_bio' => $editor->editorial_bio,
                    'edited_at' => $this->latestRevision?->created_at?->toIso8601String() ?? $this->updated_at?->toIso8601String(),
                ] : null;
            }),
            'featured_media' => $this->whenLoaded(
                'featuredMedia',
                fn (): ?array => $this->featuredMedia === null
                    ? null
                    : [
                        'id' => $this->featuredMedia->id,
                        'url' => $this->featuredMedia->url,
                        'alt' => $this->featuredMedia->alt_text,
                    ],
            ),
            'terms' => $this->whenLoaded(
                'terms',
                fn () => $this->terms->map(fn ($termTaxonomy): array => [
                    'id' => $termTaxonomy->id,
                    'taxonomy' => $termTaxonomy->taxonomy?->key,
                    'name' => $termTaxonomy->term?->name,
                    'slug' => $termTaxonomy->term?->slug,
                ]),
            ),
            'custom_fields' => $this->whenLoaded(
                'fieldValues',
                fn () => $this->fieldValues->map(fn ($fieldValue): array => [
                    'field_id' => $fieldValue->field_id,
                    'key' => $fieldValue->field?->key,
                    'label' => $fieldValue->field?->label,
                    'type' => $fieldValue->field?->type,
                    'value' => $fieldValue->value,
                ]),
            ),
            'related' => $this->whenLoaded('relatedContents', fn () => $this->relatedContents->map(fn ($content) => [
                'id' => $content->id,
                'title' => $content->title,
                'slug' => $content->slug,
                'excerpt' => $content->excerpt,
                'published_at' => $content->published_at?->toIso8601String(),
                'reading_time_minutes' => $this->readingTime((string) $content->content),
                'views_count' => (int) ($content->views_count ?? 0),
                'type' => $content->type ? ['key' => $content->type->key, 'name' => $content->type->name] : null,
                'author' => $content->author ? ['id' => $content->author->id, 'name' => $content->author->name, 'avatar_path' => $content->author->avatar_path, 'editorial_title' => $content->author->editorial_title, 'editorial_bio' => $content->author->editorial_bio] : null,
                'last_editor' => $content->latestRevision?->creator ? ['id' => $content->latestRevision->creator->id, 'name' => $content->latestRevision->creator->name, 'avatar_path' => $content->latestRevision->creator->avatar_path, 'editorial_title' => $content->latestRevision->creator->editorial_title, 'editorial_bio' => $content->latestRevision->creator->editorial_bio, 'edited_at' => $content->latestRevision?->created_at?->toIso8601String() ?? $content->updated_at?->toIso8601String()] : null,
                'featured_media' => $content->featuredMedia ? ['url' => $content->featuredMedia->url, 'alt' => $content->featuredMedia->alt_text] : null,
                'terms' => $content->terms->map(fn ($termTaxonomy) => ['taxonomy' => $termTaxonomy->taxonomy?->key, 'name' => $termTaxonomy->term?->name, 'slug' => $termTaxonomy->term?->slug]),
            ])),
            'seo' => $this->whenLoaded('seo', fn () => $this->seo),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }

    private function readingTime(string $content): int
    {
        $plainText = trim(strip_tags($content));
        $words = $plainText === ''
            ? []
            : preg_split('/\s+/u', $plainText, -1, PREG_SPLIT_NO_EMPTY);

        return max(1, (int) ceil(count($words ?: []) / 200));
    }

    private function enumValue(mixed $value): mixed
    {
        return $value instanceof BackedEnum ? $value->value : $value;
    }
}
