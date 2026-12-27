<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsComment;

final class CommentService
{
    public function moderate(CmsComment $comment, string $status): CmsComment
    {
        $comment->update(['status' => $status]);
        return $comment->fresh();
    }
}
