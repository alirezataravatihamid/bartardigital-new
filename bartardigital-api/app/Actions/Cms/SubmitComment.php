<?php

declare(strict_types=1);

namespace App\Actions\Cms;

use App\Enums\CommentStatus;
use App\Models\CmsComment;
use App\Models\CmsContent;
use App\Models\User;

final class SubmitComment
{
    public function execute(CmsContent $content, array $data,?User $user,?string $ip,?string $agent): CmsComment
    {
        abort_if($content->comment_status === 'closed', 422, 'دیدگاه برای این نوشته بسته است.');
        return $content->comments()->create([...$data, 'user_id' => $user?->id, 'author_ip' => $ip, 'user_agent' => $agent,
            'status' => CommentStatus::Pending->value]);
    }
}
