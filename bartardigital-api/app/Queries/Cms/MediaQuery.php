<?php

declare(strict_types=1);

namespace App\Queries\Cms;

use App\Models\CmsMedia;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class MediaQuery
{
    public function paginate(): LengthAwarePaginator
    {
        return CmsMedia::query()->latest()->paginate(40);
    }
}
