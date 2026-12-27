<?php

declare(strict_types=1);

namespace App\Queries\Seo;

use App\Models\SeoRedirect;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class RedirectQuery
{
    public function paginate(): LengthAwarePaginator
    {
        return SeoRedirect::query()->latest()->paginate(50);
    }
}
