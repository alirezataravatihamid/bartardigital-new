<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsContent;

final class ContentLifecycleService
{
    public function trash(CmsContent $content): void
    {
        $content->delete();
    }

    public function restore(string $id): CmsContent
    {
        $content = CmsContent::withTrashed()->findOrFail($id);
        $content->restore();
        return $content;
    }
}
