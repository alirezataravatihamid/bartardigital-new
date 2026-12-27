<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreFieldGroupRequest;
use App\Http\Requests\Admin\StoreFieldRequest;
use App\Http\Requests\Admin\UpdateFieldGroupRequest;
use App\Http\Requests\Admin\UpdateFieldRequest;
use App\Models\CmsField;
use App\Models\CmsFieldGroup;
use App\Services\Cms\CustomFieldService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class CustomFieldController extends Controller
{
    public function __construct(private CustomFieldService $service) {}

    public function index(): JsonResponse
    {
        return response()->json(['data' => $this->service->allGroups()]);
    }

    public function storeGroup(StoreFieldGroupRequest $request): JsonResponse
    {
        return response()->json(
            ['data' => $this->service->createGroup($request->validated())],
            Response::HTTP_CREATED,
        );
    }

    public function updateGroup(
        UpdateFieldGroupRequest $request,
        CmsFieldGroup $fieldGroup,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->updateGroup($fieldGroup, $request->validated()),
        ]);
    }

    public function destroyGroup(CmsFieldGroup $fieldGroup): Response
    {
        $this->service->deleteGroup($fieldGroup);

        return response()->noContent();
    }

    public function storeField(
        StoreFieldRequest $request,
        CmsFieldGroup $fieldGroup,
    ): JsonResponse {
        return response()->json(
            ['data' => $this->service->createField($fieldGroup, $request->validated())],
            Response::HTTP_CREATED,
        );
    }

    public function updateField(
        UpdateFieldRequest $request,
        CmsField $field,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->updateField($field, $request->validated()),
        ]);
    }

    public function destroyField(CmsField $field): Response
    {
        $this->service->deleteField($field);

        return response()->noContent();
    }
}
