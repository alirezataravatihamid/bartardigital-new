<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\CmsContentResource;
use App\Models\CmsContent;

final class PageController extends Controller
{
    public function show(string $slug): CmsContentResource
    {
        $page = CmsContent::query()
            ->publiclyVisible()
            ->where('slug', $slug)
            ->whereHas('type', fn ($query) => $query->where('key', 'page'))
            ->with(['type', 'author', 'featuredMedia', 'terms.taxonomy', 'terms.term', 'seo'])
            ->firstOrFail();

        return new CmsContentResource($page);
    }
}
