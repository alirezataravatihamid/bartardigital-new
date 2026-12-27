<?php

declare(strict_types=1);

namespace App\Services\Version;

use App\Models\AppVersion;

final class AppVersionAdminService
{
    public function update(AppVersion $version, array $data): AppVersion
    {
        $version->update($data);
        return $version->fresh();
    }
}
