<?php

declare(strict_types=1);

namespace App\Services\Version;

use App\Models\AppVersion;

final class AppVersionService
{
    public function policy(string $app, string $platform, string $current):?array
    {
        $policy = AppVersion::query()->where('app_name', $app)->where('platform', $platform)->first();
        if (!$policy) return null;
        return ['latest_version' => $policy->latest_version, 'minimum_version' => $policy->minimum_version, 'update_available' => version_compare($current,
            $policy->latest_version, '<'), 'force_update' => $policy->force_update || version_compare($current, $policy->minimum_version,
            '<'), 'maintenance' => $policy->maintenance, 'store_url' => $policy->store_url, 'message' => $policy->message];
    }
}
