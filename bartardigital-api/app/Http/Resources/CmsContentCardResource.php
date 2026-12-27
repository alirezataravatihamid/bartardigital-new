<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class CmsContentCardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $characters = max(0, (int) ($this->content_character_count ?? 0));
        $readingTime = max(1, (int) ceil($characters / 900));

        return [
            'id' => $this->id,
            'type' => $this->relationLoaded('type') && $this->type ? [
                'id' => $this->type->id,
                'key' => $this->type->key,
                'name' => $this->type->name,
            ] : null,
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'published_at' => $this->published_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'reading_time_minutes' => $readingTime,
            'views_count' => (int) ($this->views_count ?? 0),
            'likes_count' => (int) ($this->likes_count ?? 0),
            'author' => $this->relationLoaded('author') && $this->author ? [
                'id' => $this->author->id,
                'name' => $this->author->name,
                'avatar_path' => $this->author->avatar_path,
                'editorial_title' => $this->author->editorial_title,
                'editorial_bio' => $this->author->editorial_bio,
            ] : null,
            'last_editor' => $this->relationLoaded('latestRevision') && $this->latestRevision?->creator ? [
                'id' => $this->latestRevision->creator->id,
                'name' => $this->latestRevision->creator->name,
                'avatar_path' => $this->latestRevision->creator->avatar_path,
                'editorial_title' => $this->latestRevision->creator->editorial_title,
                'editorial_bio' => $this->latestRevision->creator->editorial_bio,
                'edited_at' => $this->latestRevision?->created_at?->toIso8601String() ?? $this->updated_at?->toIso8601String(),
            ] : null,
            'featured_media' => $this->relationLoaded('featuredMedia') && $this->featuredMedia ? [
                'url' => $this->featuredMedia->url,
                'alt' => $this->featuredMedia->alt_text,
            ] : null,
            'terms' => $this->relationLoaded('terms') ? $this->terms->map(fn ($termTaxonomy) => [
                'taxonomy' => $termTaxonomy->taxonomy?->key,
                'name' => $termTaxonomy->term?->name,
                'slug' => $termTaxonomy->term?->slug,
            ])->values() : [],
        ];
    }
}
