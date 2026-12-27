<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Ai\ReviewContentRequest;
use App\Services\Ai\ContentReviewService;
use Illuminate\Http\JsonResponse;

final class AiContentController extends Controller
{
    public function __construct(private ContentReviewService $reviewer) {}
    public function __invoke(ReviewContentRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->reviewer->review($request->validated())]);
    }
}
