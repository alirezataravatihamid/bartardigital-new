<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsContent;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class RevisionQuery
{
    public function paginate(CmsContent $content): LengthAwarePaginator
    {
        return $content->revisions()->with('creator:id,name')->paginate(30);
    }
}
