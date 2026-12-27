<?php

declare(strict_types=1);

namespace App\Queries\Cms;

use App\Models\CmsContent;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;

final class PublicBlogQuery
{
    public function paginate(array $filters): LengthAwarePaginator
    {
        return CmsContent::query()->select([
            'id', 'content_type_id', 'author_id', 'featured_media_id', 'title', 'slug', 'excerpt', 'status', 'visibility',
            'comment_status', 'is_sticky', 'published_at', 'created_at', 'updated_at',
        ])->selectRaw((CmsContent::query()->getConnection()->getDriverName() === 'sqlite' ? 'LENGTH' : 'CHAR_LENGTH').'(content) as content_character_count')->publiclyVisible()->whereHas('type', fn ($q) => $q->whereIn('key', ['post', 'buying-guide', 'review', 'news']))->with(['type',
            'author', 'latestRevision.creator', 'featuredMedia', 'terms.taxonomy', 'terms.term'])->withCount(['views', 'likes'])->when($filters['q'] ?? null, fn ($q, $v) => $q->whereFullText(['title',
                'excerpt', 'content'], $v))->when($filters['category'] ?? null, fn ($q, $v) => $q->whereHas('terms', fn ($x) => $x->whereHas('taxonomy',
                    fn ($t) => $t->where('key', 'category'))->whereHas('term', fn ($t) => $t->where('slug', $v))))->when($filters['tag'] ?? null,
                        fn ($q, $v) => $q->whereHas('terms', fn ($x) => $x->whereHas('taxonomy', fn ($t) => $t->where('key', 'tag'))->whereHas('term',
                            fn ($t) => $t->where('slug', $v))))->orderByDesc('is_sticky')->latest('published_at')->paginate(min(50, max(1,
                                (int) ($filters['per_page'] ?? 12))));
    }

    public function bySlug(string $slug): CmsContent
    {
        $raw = trim($slug, '/');
        $candidates = collect([$raw]);
        $decoded = $raw;
        for ($attempt = 0; $attempt < 3; $attempt++) {
            $next = rawurldecode($decoded);
            $candidates->push($next);
            if ($next === $decoded) {
                break;
            }
            $decoded = $next;
        }
        if (class_exists(\Normalizer::class)) {
            $candidates->each(function (string $candidate) use ($candidates): void {
                $nfc = \Normalizer::normalize($candidate, \Normalizer::FORM_C);
                $nfd = \Normalizer::normalize($candidate, \Normalizer::FORM_D);
                if (is_string($nfc)) {
                    $candidates->push($nfc);
                }
                if (is_string($nfd)) {
                    $candidates->push($nfd);
                }
            });
        }
        $candidates = $candidates->map(fn ($value) => trim((string) $value, '/'))->filter()->unique()->values();
        $content = CmsContent::query()->publiclyVisible()->where(function ($query) use ($candidates): void {
            $query->whereIn('slug', $candidates->all());
            $candidates->filter(fn ($value) => Str::isUlid($value))->each(fn ($value) => $query->orWhere($query->getModel()->getQualifiedKeyName(), $value));
        })->whereHas('type', fn ($q) => $q->whereIn('key', ['post', 'buying-guide', 'review', 'news']))
            ->with(['type', 'author', 'latestRevision.creator', 'featuredMedia', 'terms.taxonomy', 'terms.term', 'seo',
                'relatedContents' => fn ($q) => $q->publiclyVisible()->with(['type', 'author', 'latestRevision.creator', 'featuredMedia', 'terms.taxonomy', 'terms.term'])->latest('published_at')->limit(6),
            ])->withCount(['views', 'likes'])->firstOrFail();

        if ($content->relatedContents->isEmpty()) {
            $termIds = $content->terms->pluck('id')->filter()->values();
            $related = CmsContent::query()->publiclyVisible()->whereKeyNot($content->id)
                ->whereHas('type', fn ($q) => $q->whereIn('key', ['post', 'buying-guide', 'review', 'news']))
                ->when($termIds->isNotEmpty(), fn ($q) => $q->whereHas('terms', fn ($term) => $term->whereIn('cms_term_taxonomies.id', $termIds)))
                ->with(['type', 'author', 'latestRevision.creator', 'featuredMedia', 'terms.taxonomy', 'terms.term'])->withCount(['views', 'likes'])
                ->latest('published_at')->limit(6)->get();
            $content->setRelation('relatedContents', $related);
        }

        return $content;
    }
}
