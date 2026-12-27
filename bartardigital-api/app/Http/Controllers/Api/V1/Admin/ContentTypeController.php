<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreContentTypeRequest;
use App\Http\Requests\Admin\UpdateContentTypeRequest;
use App\Models\CmsContentType;
use App\Services\Cms\ContentTypeService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class ContentTypeController extends Controller
{
    public function __construct(private ContentTypeService $service) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->service->all(),
        ]);
    }

    public function store(StoreContentTypeRequest $request): JsonResponse
    {
        return response()->json([
            'data' => $this->service->create($request->validated()),
        ], Response::HTTP_CREATED);
    }

    public function update(
        UpdateContentTypeRequest $request,
        CmsContentType $contentType,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->update(
                $contentType,
                $request->validated(),
            ),
        ]);
    }

    public function destroy(CmsContentType $contentType): Response
    {
        $this->service->delete($contentType);

        return response()->noContent();
    }
}
