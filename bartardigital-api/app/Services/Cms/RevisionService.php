<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsContent;
use App\Models\CmsContentRevision;

final class RevisionService
{
    public function capture(
        CmsContent $content,
        ?string $userId,
        ?string $summary = null,
    ): CmsContentRevision {
        $revisionNumber = (int) $content->revisions()
            ->max('revision_number') + 1;

        return $content->revisions()->create([
            'created_by' => $userId,
            'revision_number' => $revisionNumber,
            'snapshot' => $content->only($content->getFillable()),
            'change_summary' => $summary,
        ]);
    }
}
