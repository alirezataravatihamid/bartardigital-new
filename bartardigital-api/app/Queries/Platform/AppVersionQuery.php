<?php

declare(strict_types=1);

namespace App\Queries\Platform;

use App\Models\AppVersion;
use Illuminate\Support\Collection;

final class AppVersionQuery
{
    public function all(): Collection
    {
        return AppVersion::query()->orderBy('app_name')->orderBy('platform')->get();
    }
}
