<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ModerateCommentRequest;
use App\Models\CmsComment;
use App\Queries\Cms\CommentQuery;
use App\Services\Cms\CommentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CommentModerationController extends Controller
{
    public function __construct(
        private CommentQuery $query,
        private CommentService $service,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $this->query->paginate(
                $request->string('status')->toString() ?: null,
            ),
        );
    }

    public function update(
        ModerateCommentRequest $request,
        CmsComment $comment,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->moderate(
                $comment,
                $request->string('status')->toString(),
            ),
        ]);
    }
}
