<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\CmsContentCardResource;
use App\Http\Resources\CmsContentResource;
use App\Queries\Cms\PublicBlogQuery;
use App\Models\CmsContentLike;
use App\Services\Cms\ContentAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class BlogController extends Controller
{
    public function __construct(private PublicBlogQuery $query, private ContentAnalyticsService $analytics)
    {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        return CmsContentCardResource::collection($this->query->paginate($request->only(['q', 'category', 'tag', 'per_page'])));
    }

    public function show(Request $request, string $slug): CmsContentResource
    {
        $content = $this->query->bySlug($slug);
        if ($this->analytics->recordView($content, $request)) {
            $content->setAttribute('views_count', ((int) ($content->views_count ?? 0)) + 1);
        }
        return new CmsContentResource($content);
    }
    public function toggleLike(Request $request, string $slug): JsonResponse
    {
        $content = $this->query->bySlug($slug);
        $signature = $request->user() ? 'user|'.$request->user()->id.'|'.config('app.key') : implode('|', [(string) $request->ip(), (string) $request->userAgent(), (string) config('app.key')]);
        $hash = hash('sha256', $signature);
        $like = CmsContentLike::query()->where('content_id', $content->id)->where('visitor_hash', $hash)->first();

        if ($like) {
            $like->delete();
            $liked = false;
        } else {
            CmsContentLike::query()->create([
                'content_id' => $content->id,
                'user_id' => $request->user()?->id,
                'visitor_hash' => $hash,
                'liked_at' => now(),
            ]);
            $liked = true;
        }

        return response()->json([
            'data' => [
                'liked' => $liked,
                'likes_count' => CmsContentLike::query()->where('content_id', $content->id)->count(),
            ],
        ]);
    }

}
