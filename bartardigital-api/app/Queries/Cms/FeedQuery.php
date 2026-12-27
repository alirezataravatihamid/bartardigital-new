<?php

declare(strict_types=1);

namespace App\Queries\Cms;

use App\Models\CmsContent;
use Illuminate\Support\Collection;

final class FeedQuery
{
    public function latest(int $limit = 30): Collection
    {
        return CmsContent::query()->publiclyVisible()->whereHas('type', fn ($q) => $q->where('key', 'post'))->with('author')->latest('published_at')->limit($limit)->get();
    }
}
