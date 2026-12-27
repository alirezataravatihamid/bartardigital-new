<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\AutosaveRequest;
use App\Models\CmsContent;
use App\Services\Cms\AutosaveService;
use Illuminate\Http\JsonResponse;

final class AutosaveController extends Controller
{
    public function __construct(private AutosaveService $service)
    {
    }

    public function store(AutosaveRequest $request, CmsContent $content): JsonResponse
    {
        return response()->json(['data' => $this->service->save($content, $request->user(), $request->validated('snapshot'))]);
    }

    public function show(CmsContent $content): JsonResponse
    {
        return response()->json(['data' => $this->service->get($content, request()->user())]);
    }
}
