<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreMenuRequest;
use App\Http\Requests\Admin\UpdateMenuRequest;
use App\Http\Requests\Admin\UpsertMenuItemRequest;
use App\Models\CmsMenu;
use App\Models\CmsMenuItem;
use App\Services\Cms\MenuService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class MenuController extends Controller
{
    public function __construct(private MenuService $service) {}

    public function index(): JsonResponse
    {
        return response()->json(['data' => $this->service->all()]);
    }

    public function store(StoreMenuRequest $request): JsonResponse
    {
        return response()->json(
            ['data' => $this->service->create($request->validated())],
            Response::HTTP_CREATED,
        );
    }

    public function update(UpdateMenuRequest $request, CmsMenu $menu): JsonResponse
    {
        return response()->json([
            'data' => $this->service->update($menu, $request->validated()),
        ]);
    }

    public function destroy(CmsMenu $menu): Response
    {
        $this->service->delete($menu);

        return response()->noContent();
    }

    public function storeItem(
        UpsertMenuItemRequest $request,
        CmsMenu $menu,
    ): JsonResponse {
        return response()->json(
            ['data' => $this->service->createItem($menu, $request->validated())],
            Response::HTTP_CREATED,
        );
    }

    public function updateItem(
        UpsertMenuItemRequest $request,
        CmsMenuItem $menuItem,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->updateItem($menuItem, $request->validated()),
        ]);
    }

    public function destroyItem(CmsMenuItem $menuItem): Response
    {
        $this->service->deleteItem($menuItem);

        return response()->noContent();
    }
}
