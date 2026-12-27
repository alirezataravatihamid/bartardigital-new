<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\Seller;
use App\Models\SellerOffer;
use App\Models\Warehouse;
use App\Services\Operations\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

final class OperationsController extends Controller
{
    public function __construct(private InventoryService $inventory) {}

    public function warehouses(Request $request): JsonResponse
    {
        $rows = Warehouse::query()->with('seller:id,name')->withCount('inventories')
            ->when($request->string('q')->toString(), fn ($q, $search) => $q->where(fn ($x) => $x->where('name', 'like', "%{$search}%")->orWhere('code', 'like', "%{$search}%")))
            ->orderByDesc('is_active')->orderBy('name')->paginate(min(100, max(1, $request->integer('per_page', 50))));
        return response()->json($rows);
    }

    public function storeWarehouse(Request $request): JsonResponse
    {
        $data = $request->validate([
            'seller_id' => ['nullable', 'string', 'exists:sellers,id'], 'name' => ['required', 'string', 'max:160'],
            'code' => ['required', 'string', 'max:50', 'unique:warehouses,code'], 'address' => ['nullable', 'array'], 'is_active' => ['boolean'],
        ]);
        return response()->json(['data' => Warehouse::query()->create($data)], Response::HTTP_CREATED);
    }

    public function updateWarehouse(Request $request, Warehouse $warehouse): JsonResponse
    {
        $data = $request->validate([
            'seller_id' => ['nullable', 'string', 'exists:sellers,id'], 'name' => ['sometimes', 'string', 'max:160'],
            'code' => ['sometimes', 'string', 'max:50', Rule::unique('warehouses', 'code')->ignore($warehouse->id)],
            'address' => ['nullable', 'array'], 'is_active' => ['boolean'],
        ]);
        $warehouse->update($data);
        return response()->json(['data' => $warehouse->fresh('seller:id,name')]);
    }

    public function destroyWarehouse(Warehouse $warehouse): Response
    {
        abort_if($warehouse->inventories()->where('quantity', '>', 0)->exists(), 422, 'انبار دارای موجودی است و قابل حذف نیست.');
        $warehouse->delete();
        return response()->noContent();
    }

    public function inventories(Request $request): JsonResponse
    {
        $rows = Inventory::query()->with([
            'warehouse:id,name,code,seller_id',
            'offer:id,seller_id,variant_id,price,status',
            'offer.seller:id,name', 'offer.variant:id,product_id,name,sku', 'offer.variant.product:id,name,sku,thumbnail_path',
        ])->when($request->string('warehouse_id')->toString(), fn ($q, $id) => $q->where('warehouse_id', $id))
          ->when($request->string('seller_id')->toString(), fn ($q, $id) => $q->whereHas('offer', fn ($x) => $x->where('seller_id', $id)))
          ->when($request->boolean('low_stock'), fn ($q) => $q->whereRaw('(quantity - reserved_quantity) <= low_stock_threshold'))
          ->orderBy('quantity')->paginate(min(200, max(1, $request->integer('per_page', 100))));
        return response()->json($rows);
    }

    public function adjustInventory(Request $request, Inventory $inventory): JsonResponse
    {
        $data = $request->validate(['quantity' => ['required', 'integer', 'min:0', 'max:100000000'], 'reason' => ['nullable', 'string', 'max:220'], 'reference' => ['nullable', 'string', 'max:160']]);
        $updated = $this->inventory->adjust($inventory->offer, $inventory->warehouse, (int) $data['quantity'], $request->user(), $data['reason'] ?? null, $data['reference'] ?? null);
        return response()->json(['data' => $updated]);
    }

    public function movements(Request $request): JsonResponse
    {
        $rows = InventoryMovement::query()->with(['warehouse:id,name,code', 'offer:id,variant_id,seller_id', 'offer.variant:id,product_id,name,sku', 'offer.variant.product:id,name,sku', 'actor:id,name'])
            ->when($request->string('warehouse_id')->toString(), fn ($q, $id) => $q->where('warehouse_id', $id))
            ->latest()->paginate(min(200, max(1, $request->integer('per_page', 100))));
        return response()->json($rows);
    }

    public function sellers(): JsonResponse
    {
        return response()->json(['data' => Seller::query()->where('status', 'active')->orderBy('name')->get(['id', 'name'])]);
    }
}
