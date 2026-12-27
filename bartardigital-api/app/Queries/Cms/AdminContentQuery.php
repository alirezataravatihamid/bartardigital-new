<?php

declare(strict_types=1);

namespace App\Queries\Cms;

use App\Models\CmsContent;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class AdminContentQuery
{
    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = CmsContent::query();
        if (($filters['trash'] ?? null) === 'only') $query->onlyTrashed();
        elseif (($filters['trash'] ?? null) === 'with') $query->withTrashed();

        return $query->with(['type', 'author', 'latestRevision.creator', 'featuredMedia', 'seo'])
            ->withCount(['views', 'likes'])
            ->when($filters['type'] ?? null, fn ($q, $v) => $q->whereHas('type', fn ($x) => $x->where('key', $v)))
            ->when($filters['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filters['q'] ?? null, function ($q, $v): void {
                $q->where(function ($search) use ($v): void {
                    $search->where('title', 'like', "%{$v}%")->orWhere('excerpt', 'like', "%{$v}%");
                });
            })
            ->latest('updated_at')
            ->paginate(min(100, max(1, (int) ($filters['per_page'] ?? 25))));
    }

    public function detail(CmsContent $content): CmsContent
    {
        return $content->load(['type', 'author', 'latestRevision.creator', 'featuredMedia', 'terms.taxonomy', 'terms.term', 'seo', 'contributors'])
            ->loadCount(['views', 'likes']);
    }
}
