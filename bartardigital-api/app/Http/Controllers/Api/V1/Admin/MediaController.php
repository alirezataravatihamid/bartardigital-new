<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreMediaRequest;
use App\Http\Requests\Admin\UpdateMediaRequest;
use App\Models\CmsMedia;
use App\Models\User;
use App\Queries\Cms\MediaQuery;
use App\Services\Cms\MediaService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class MediaController extends Controller
{
    public function __construct(
        private MediaQuery $query,
        private MediaService $service,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json($this->query->paginate());
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json([
            'data' => $this->service->upload(
                file: $request->file('file'),
                user: $user,
                data: $request->safe()->except('file'),
            ),
        ], Response::HTTP_CREATED);
    }

    public function update(
        UpdateMediaRequest $request,
        CmsMedia $media,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->update(
                $media,
                $request->validated(),
            ),
        ]);
    }

    public function destroy(CmsMedia $media): Response
    {
        $this->service->delete($media);

        return response()->noContent();
    }
}
