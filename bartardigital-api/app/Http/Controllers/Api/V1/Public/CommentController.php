<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Actions\Cms\SubmitComment;
use App\Enums\CommentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\StoreCommentRequest;
use App\Models\CmsComment;
use App\Models\CmsContent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CommentController extends Controller
{
    public function index(Request $request, CmsContent $content): JsonResponse
    {
        abort_unless(CmsContent::query()->publiclyVisible()->whereKey($content->id)->exists(), 404);
        abort_unless($content->comment_status === 'open', 404);

        $comments = CmsComment::query()
            ->where('content_id', $content->id)
            ->whereNull('parent_id')
            ->where('status', CommentStatus::Approved->value)
            ->with(['replies' => fn ($query) => $query
                ->where('status', CommentStatus::Approved->value)
                ->oldest()])
            ->oldest()
            ->paginate(min(50, max(1, (int) $request->integer('per_page', 20))));

        return response()->json([
            'data' => collect($comments->items())->map(fn (CmsComment $comment): array => $this->serialize($comment)),
            'meta' => [
                'current_page' => $comments->currentPage(),
                'last_page' => $comments->lastPage(),
                'per_page' => $comments->perPage(),
                'total' => $comments->total(),
            ],
        ]);
    }

    public function store(StoreCommentRequest $request, CmsContent $content, SubmitComment $action): JsonResponse
    {
        abort_unless(CmsContent::query()->publiclyVisible()->whereKey($content->id)->exists(), 404);
        abort_unless($content->comment_status === 'open', 422, 'ارسال دیدگاه برای این محتوا بسته است.');

        $comment = $action->execute(
            $content,
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->userAgent(),
        );

        return response()->json([
            'message' => 'دیدگاه پس از بررسی منتشر می‌شود.',
            'data' => $comment,
        ], 201);
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(CmsComment $comment): array
    {
        return [
            'id' => $comment->id,
            'author_name' => $comment->author_name ?: 'کاربر',
            'body' => $comment->body,
            'created_at' => $comment->created_at?->toIso8601String(),
            'replies' => $comment->relationLoaded('replies')
                ? $comment->replies->map(fn (CmsComment $reply): array => $this->serialize($reply))->values()
                : [],
        ];
    }
}
