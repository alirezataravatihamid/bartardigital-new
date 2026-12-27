<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTemplateRequest;
use App\Http\Requests\Admin\UpdateTemplateRequest;
use App\Models\CmsTemplate;
use App\Services\Cms\TemplateService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class TemplateController extends Controller
{
    public function __construct(private TemplateService $service) {}

    public function index(): JsonResponse
    {
        return response()->json(['data' => $this->service->all()]);
    }

    public function store(StoreTemplateRequest $request): JsonResponse
    {
        return response()->json(
            ['data' => $this->service->create($request->validated())],
            Response::HTTP_CREATED,
        );
    }

    public function update(
        UpdateTemplateRequest $request,
        CmsTemplate $template,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->update($template, $request->validated()),
        ]);
    }

    public function destroy(CmsTemplate $template): Response
    {
        $this->service->delete($template);

        return response()->noContent();
    }
}
