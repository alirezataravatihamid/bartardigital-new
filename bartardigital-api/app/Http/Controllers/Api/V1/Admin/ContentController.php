<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Data\Cms\ContentData;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\StoreContentRequest;
use App\Http\Requests\Cms\UpdateContentRequest;
use App\Http\Resources\CmsContentResource;
use App\Models\CmsContent;
use App\Models\User;
use App\Queries\Cms\AdminContentQuery;
use App\Services\Cms\ContentLifecycleService;
use App\Services\Cms\ContentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

final class ContentController extends Controller
{
    public function __construct(
        private ContentService $contentService,
        private AdminContentQuery $contentQuery,
        private ContentLifecycleService $lifecycle,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return CmsContentResource::collection(
            $this->contentQuery->paginate(
                $request->only(['type', 'status', 'q', 'per_page', 'trash']),
            ),
        );
    }

    public function store(StoreContentRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $content = $this->contentService->create(
            data: ContentData::from($request->validated()),
            author: $user,
        );

        return (new CmsContentResource($content))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(CmsContent $content): CmsContentResource
    {
        return new CmsContentResource(
            $this->contentQuery->detail($content),
        );
    }

    public function update(
        UpdateContentRequest $request,
        CmsContent $content,
    ): CmsContentResource {
        /** @var User $user */
        $user = $request->user();

        return new CmsContentResource(
            $this->contentService->update(
                content: $content,
                data: ContentData::from($request->validated()),
                editor: $user,
            ),
        );
    }

    public function destroy(CmsContent $content): Response
    {
        $this->lifecycle->trash($content);

        return response()->noContent();
    }

    public function restore(string $content): CmsContentResource
    {
        return new CmsContentResource(
            $this->lifecycle->restore($content),
        );
    }
    public function forceDestroy(string $content): Response
    {
        $row = CmsContent::withTrashed()->findOrFail($content);
        $row->forceDelete();
        return response()->noContent();
    }

}
