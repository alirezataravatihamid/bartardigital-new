<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsContent;
use App\Models\CmsContentAutosave;
use App\Models\User;

final class AutosaveService
{
    public function save(CmsContent $content, User $user, array $snapshot): CmsContentAutosave
    {
        return $content->autosaves()->updateOrCreate(['user_id' => $user->id],['snapshot' => $snapshot]);
    }

    public function get(CmsContent $content, User $user):?CmsContentAutosave
    {
        return $content->autosaves()->where('user_id', $user->id)->first();
    }
}
