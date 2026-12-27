<?php

declare(strict_types=1);

namespace App\Queries\Cms;

use App\Models\CmsComment;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class CommentQuery
{
    public function paginate(?string $status): LengthAwarePaginator
    {
        return CmsComment::query()->with('content:id,title,slug')->when($status, fn ($q, $v) => $q->where('status', $v))->latest()->paginate(30);
    }
}
