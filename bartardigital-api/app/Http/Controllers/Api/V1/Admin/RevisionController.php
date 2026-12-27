<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CmsContentResource;
use App\Models\CmsContent;
use App\Services\Cms\ContentService;
use App\Services\Cms\RevisionQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RevisionController extends Controller
{
    public function __construct(private RevisionQuery $query, private ContentService $service)
    {
    }

    public function index(CmsContent $content): JsonResponse
    {
        return response()->json($this->query->paginate($content));
    }

    public function restore(Request $request, CmsContent $content, int $revision): CmsContentResource
    {
        return new CmsContentResource($this->service->restoreRevision($content, $revision, $request->user()->id));
    }
}
