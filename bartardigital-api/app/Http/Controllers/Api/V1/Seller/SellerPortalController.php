<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Seller;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use App\Models\Seller;
use App\Models\SellerOffer;
use App\Models\SellerProductRequest;
use App\Models\SellerReturnRequest;
use App\Models\SellerSettlement;
use App\Models\SellerShipment;
use App\Models\Warehouse;
use App\Services\Marketplace\SellerOfferService;
use App\Services\Marketplace\SellerOfferSnapshot;
use App\Services\Operations\InventoryService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class SellerPortalController extends Controller
{
    public function dashboard(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $baseItems = OrderItem::query()->where('seller_id', $seller->id);
        $validItems = (clone $baseItems)->whereHas('order', fn (Builder $query) => $query->where('payment_status', 'paid')->whereNotIn('status', ['cancelled', 'refunded']));

        $recentOrders = Order::query()
            ->whereHas('items', fn (Builder $query) => $query->where('seller_id', $seller->id))
            ->with(['items' => fn ($query) => $query->where('seller_id', $seller->id)])
            ->latest()
            ->limit(8)
            ->get()
            ->map(fn (Order $order) => $this->orderPayload($order));

        $lowStockQuery = SellerOffer::query()->where('seller_id', $seller->id)->lowStock();
        $lowStockCount = (clone $lowStockQuery)->count();
        $lowStock = $lowStockQuery->with(['seller', 'variant.product.brand', 'variant.product.category', 'inventories'])
            ->orderBy('id')->limit(10)->get()->map(fn (SellerOffer $offer) => $this->offerPayload($offer));

        $salesMonth = (int) (clone $validItems)->whereHas('order', fn (Builder $query) => $query->where('created_at', '>=', now()->startOfMonth()))->sum('line_total');
        $commissionMonth = (int) round($salesMonth * ((float) $seller->commission_rate) / 100);
        $salesChart = OrderItem::query()->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->selectRaw('DATE(orders.created_at) day, SUM(order_items.line_total) sales, COUNT(DISTINCT orders.id) orders_count')
            ->where('order_items.seller_id', $seller->id)->where('orders.payment_status', 'paid')->whereNotIn('orders.status', ['cancelled', 'refunded'])
            ->where('orders.created_at', '>=', now()->subDays(29)->startOfDay())->groupBy('day')->orderBy('day')->get();

        return response()->json([
            'data' => [
                'seller' => $seller->only(['id', 'name', 'slug', 'status', 'commission_rate', 'logo_path', 'rating_average', 'rating_count', 'satisfaction_rate', 'on_time_delivery_rate', 'successful_orders', 'performance_badge']),
                'sales_total' => (int) (clone $validItems)->sum('line_total'),
                'sales_today' => (int) (clone $validItems)->whereHas('order', fn (Builder $query) => $query->whereDate('created_at', today()))->sum('line_total'),
                'orders_count' => (clone $baseItems)->distinct('order_id')->count('order_id'),
                'pending_orders' => (clone $baseItems)->whereHas('order', fn (Builder $query) => $query->whereIn('status', ['pending', 'processing']))->distinct('order_id')->count('order_id'),
                'offers_count' => $seller->offers()->count(),
                'active_offers' => $seller->offers()->where('status', 'active')->count(),
                'low_stock_count' => $lowStockCount,
                'open_returns' => SellerReturnRequest::query()->where('seller_id', $seller->id)->whereIn('status', ['requested', 'approved', 'received'])->count(),
                'pending_settlements' => SellerSettlement::query()->where('seller_id', $seller->id)->whereIn('status', ['pending', 'approved'])->count(),
                'pending_settlement_amount' => (int) SellerSettlement::query()->where('seller_id', $seller->id)->whereIn('status', ['pending', 'approved'])->sum('net_amount'),
                'sales_month' => $salesMonth,
                'commission_month' => $commissionMonth,
                'net_sales_month' => max(0, $salesMonth - $commissionMonth),
                'sales_chart' => $salesChart,
                'recent_orders' => $recentOrders,
                'low_stock' => $lowStock,
            ],
        ]);
    }

    public function offers(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $query = SellerOffer::query()
            ->where('seller_id', $seller->id)
            ->with(['seller', 'variant.product.brand', 'variant.product.category', 'inventories.warehouse'])
            ->latest();

        if ($request->filled('id')) {
            $query->whereKey((string) $request->input('id'));
        }

        if ($request->filled('q')) {
            $term = trim((string) $request->string('q'));
            $query->where(fn (Builder $builder) => $builder->where('seller_sku', 'like', "%{$term}%")->orWhereHas('variant', fn ($variant) => $variant->where('sku', 'like', "%{$term}%")->orWhereHas('product', fn ($product) => $product->where('name', 'like', "%{$term}%"))));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        $paginator = $query->paginate(min(100, max(1, (int) $request->input('per_page', 30))));
        $paginator->setCollection($paginator->getCollection()->map(fn (SellerOffer $offer) => $this->offerPayload($offer)));

        return response()->json([...$paginator->toArray(), 'meta' => ['current_page' => $paginator->currentPage(), 'last_page' => $paginator->lastPage(), 'per_page' => $paginator->perPage(), 'total' => $paginator->total()]]);
    }

    public function orders(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $query = Order::query()
            ->whereHas('items', fn (Builder $builder) => $builder->where('seller_id', $seller->id))
            ->with(['items' => fn ($builder) => $builder->where('seller_id', $seller->id), 'shippingMethod'])
            ->latest();

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        if ($request->filled('q')) {
            $term = trim((string) $request->input('q'));
            $query->where(fn ($builder) => $builder->where('number', 'like', "%{$term}%")->orWhere('customer_name', 'like', "%{$term}%"));
        }
        $paginator = $query->paginate(min(100, max(1, (int) $request->input('per_page', 30))));
        $paginator->setCollection($paginator->getCollection()->map(fn (Order $order) => $this->orderPayload($order)));

        return response()->json([...$paginator->toArray(), 'meta' => ['current_page' => $paginator->currentPage(), 'last_page' => $paginator->lastPage(), 'per_page' => $paginator->perPage(), 'total' => $paginator->total()]]);
    }

    public function options(): JsonResponse
    {
        return response()->json([
            'categories' => ProductCategory::query()->where('is_active', true)->orderBy('position')->get(['id', 'name', 'slug']),
            'brands' => Brand::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'slug']),
        ]);
    }

    public function catalog(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $term = trim((string) $request->string('q'));
        $query = Product::query()->published()->with(['brand:id,name', 'category:id,name', 'variants.offers' => fn ($offer) => $offer->where('seller_id', $seller->id)]);
        if ($term !== '') {
            $query->where(fn (Builder $builder) => $builder->where('name', 'like', "%{$term}%")->orWhere('sku', 'like', "%{$term}%"));
        }
        $rows = $query->latest('published_at')->limit(30)->get()->map(fn (Product $product) => [
            'id' => $product->id,
            'name' => $product->name,
            'sku' => $product->sku,
            'thumbnail_path' => $product->thumbnail_path,
            'brand' => $product->brand?->name,
            'category' => $product->category?->name,
            'variants' => $product->variants->map(fn (ProductVariant $variant) => [
                'id' => $variant->id,
                'name' => $variant->name,
                'sku' => $variant->sku,
                'attributes' => $variant->attributes,
                'already_offered' => $variant->offers->isNotEmpty(),
            ])->values(),
        ])->values();

        return response()->json(['data' => $rows]);
    }

    public function storeOffer(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $data = $request->validate([
            'variant_id' => ['required', 'string', 'exists:product_variants,id'],
            'seller_sku' => ['nullable', 'string', 'max:100'],
            'price' => ['required', 'integer', 'min:0', 'max:9000000000000'],
            'compare_at_price' => ['nullable', 'integer', 'min:0', 'max:9000000000000'],
            'warranty' => ['nullable', 'string', 'max:190'],
            'lead_time_days' => ['nullable', 'integer', 'min:0', 'max:365'],
            'stock' => ['required', 'integer', 'min:0', 'max:100000000'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0', 'max:100000000'],
        ]);
        if (! empty($data['compare_at_price']) && $data['compare_at_price'] < $data['price']) {
            throw ValidationException::withMessages(['compare_at_price' => 'قیمت قبل از تخفیف نباید کمتر از قیمت فروش باشد.']);
        }
        $offer = app(SellerOfferService::class)->create($seller, $data, (string) $request->user()->id);

        return response()->json(['message' => 'پیشنهاد فروش شما ثبت شد.', 'data' => $this->offerPayload($offer->fresh(['variant.product.brand', 'variant.product.category', 'inventories.warehouse']))], 201);
    }

    public function productRequests(Request $request): JsonResponse
    {
        $seller = $this->seller($request);

        return response()->json(['data' => SellerProductRequest::query()->where('seller_id', $seller->id)->with(['category:id,name', 'brand:id,name', 'approvedProduct:id,name,slug'])->latest()->get()]);
    }

    public function storeProductRequest(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $data = $request->validate([
            'category_id' => ['required', 'string', 'exists:product_categories,id'],
            'brand_id' => ['nullable', 'string', 'exists:brands,id'],
            'name' => ['required', 'string', 'max:250'],
            'sku' => ['nullable', 'string', 'max:100'],
            'short_description' => ['nullable', 'string', 'max:1000'],
            'description' => ['nullable', 'string'],
            'thumbnail_path' => ['nullable', 'string', 'max:1000'],
            'gallery' => ['nullable', 'array', 'max:20'],
            'gallery.*' => ['string', 'max:1000'],
            'attributes' => ['nullable', 'array'],
            'variants' => ['required', 'array', 'min:1', 'max:100'],
            'variants.*.name' => ['required', 'string', 'max:180'],
            'variants.*.sku' => ['required', 'string', 'max:100'],
            'variants.*.attributes' => ['nullable', 'array'],
            'variants.*.image_path' => ['nullable', 'string', 'max:1000'],
            'variants.*.weight_grams' => ['nullable', 'integer', 'min:0'],
            'variants.*.price' => ['required', 'integer', 'min:0'],
            'variants.*.compare_at_price' => ['nullable', 'integer', 'min:0'],
            'variants.*.stock' => ['required', 'integer', 'min:0'],
            'variants.*.lead_time_days' => ['nullable', 'integer', 'min:0', 'max:365'],
        ]);
        $row = SellerProductRequest::query()->create([...$data, 'seller_id' => $seller->id, 'status' => 'pending']);

        return response()->json(['message' => 'درخواست ایجاد کالا برای بررسی مدیر ارسال شد.', 'data' => $row->load(['category:id,name', 'brand:id,name'])], 201);
    }

    public function shipments(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $orders = Order::query()->whereHas('items', fn (Builder $builder) => $builder->where('seller_id', $seller->id))
            ->with(['items' => fn ($builder) => $builder->where('seller_id', $seller->id)])
            ->when($request->filled('order'), fn ($query) => $query->whereKey((string) $request->input('order')))->latest()->limit(100)->get();
        $shipments = SellerShipment::query()->where('seller_id', $seller->id)->whereIn('order_id', $orders->modelKeys())->get()->keyBy('order_id');

        return response()->json(['data' => $orders->map(function (Order $order) use ($shipments) {
            $shipment = $shipments->get($order->id);

            return [...$this->orderPayload($order), 'shipment' => $shipment ? [
                'id' => $shipment->id, 'status' => $shipment->status, 'carrier_name' => $shipment->carrier_name,
                'tracking_code' => $shipment->tracking_code, 'note' => $shipment->note,
                'shipped_at' => $shipment->shipped_at?->toIso8601String(), 'delivered_at' => $shipment->delivered_at?->toIso8601String(),
            ] : null];
        })->values()]);
    }

    public function updateShipment(Request $request, Order $order): JsonResponse
    {
        $seller = $this->seller($request);
        abort_unless($order->items()->where('seller_id', $seller->id)->exists(), 404);
        $data = $request->validate([
            'status' => ['required', Rule::in(['preparing', 'ready', 'shipped', 'delivered', 'cancelled'])],
            'carrier_name' => ['nullable', 'string', 'max:120'],
            'tracking_code' => ['nullable', 'string', 'max:160'],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);
        $shipment = SellerShipment::query()->updateOrCreate(['seller_id' => $seller->id, 'order_id' => $order->id], $data);
        if ($data['status'] === 'shipped' && ! $shipment->shipped_at) {
            $shipment->update(['shipped_at' => now()]);
        }
        if ($data['status'] === 'delivered' && ! $shipment->delivered_at) {
            $shipment->update(['delivered_at' => now()]);
        }

        return response()->json(['message' => 'وضعیت ارسال فروشنده بروزرسانی شد.', 'data' => $shipment->fresh()]);
    }

    public function finance(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $commissionRate = (float) $seller->commission_rate;
        $paidItems = OrderItem::query()->where('seller_id', $seller->id)
            ->whereHas('order', fn (Builder $query) => $query->where('payment_status', 'paid')->whereNotIn('status', ['cancelled', 'refunded']));
        $refundedItemIds = SellerReturnRequest::query()->where('seller_id', $seller->id)->where('status', 'refunded')->select('order_item_id');
        $completedItems = (clone $paidItems)->whereHas('order', fn (Builder $query) => $query->where('status', 'completed'))->whereNotIn('id', $refundedItemIds);
        $gross = (int) (clone $paidItems)->sum('line_total');
        $completedGross = (int) (clone $completedItems)->sum('line_total');
        $commission = (int) round($gross * $commissionRate / 100);
        $completedCommission = (int) round($completedGross * $commissionRate / 100);
        $paidSettlements = (int) SellerSettlement::query()->where('seller_id', $seller->id)->where('status', 'paid')->sum('net_amount');
        $scheduledSettlements = (int) SellerSettlement::query()->where('seller_id', $seller->id)->whereIn('status', ['pending', 'approved'])->sum('net_amount');
        $reservedSettlements = $paidSettlements + $scheduledSettlements;
        $available = max(0, $completedGross - $completedCommission - $reservedSettlements);
        $settlements = SellerSettlement::query()->where('seller_id', $seller->id)->latest()->limit(50)->get();

        return response()->json(['data' => [
            'gross_sales' => $gross,
            'commission_rate' => $commissionRate,
            'commission_total' => $commission,
            'net_sales' => max(0, $gross - $commission),
            'available_balance' => $available,
            'paid_settlements' => $paidSettlements,
            'scheduled_settlements' => $scheduledSettlements,
            'pending_balance' => max(0, ($gross - $commission) - $completedGross + $completedCommission),
            'settlements' => $settlements,
        ]]);
    }

    public function returns(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $query = SellerReturnRequest::query()->where('seller_id', $seller->id)
            ->with(['order:id,number,status,created_at', 'orderItem:id,product_name,variant_name,quantity,line_total', 'user:id,name,mobile']);
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json($query->latest()->paginate(30));
    }

    public function updateReturn(Request $request, SellerReturnRequest $sellerReturnRequest): JsonResponse
    {
        $seller = $this->seller($request);
        abort_unless($sellerReturnRequest->seller_id === $seller->id, 404);
        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected', 'received', 'refunded'])],
            'seller_note' => ['nullable', 'string', 'max:3000'],
        ]);
        $resolved = in_array($data['status'], ['rejected', 'refunded'], true) ? now() : $sellerReturnRequest->resolved_at;
        $sellerReturnRequest->update([...$data, 'resolved_at' => $resolved]);

        return response()->json(['message' => 'وضعیت مرجوعی بروزرسانی شد.', 'data' => $sellerReturnRequest->fresh()->load(['order', 'orderItem', 'user'])]);
    }

    public function warehouses(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $rows = Warehouse::query()
            ->where('seller_id', $seller->id)
            ->withCount('inventories')
            ->withSum('inventories as quantity_total', 'quantity')
            ->withSum('inventories as reserved_total', 'reserved_quantity')
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get()
            ->map(fn (Warehouse $warehouse) => [
                'id' => $warehouse->id,
                'name' => $warehouse->name,
                'code' => $warehouse->code,
                'address' => $warehouse->address,
                'is_active' => (bool) $warehouse->is_active,
                'inventories_count' => (int) $warehouse->inventories_count,
                'quantity_total' => (int) ($warehouse->quantity_total ?? 0),
                'reserved_total' => (int) ($warehouse->reserved_total ?? 0),
                'available_total' => max(0, (int) ($warehouse->quantity_total ?? 0) - (int) ($warehouse->reserved_total ?? 0)),
            ]);

        return response()->json(['data' => $rows]);
    }

    public function storeWarehouse(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'code' => ['required', 'string', 'max:50', 'alpha_dash', 'unique:warehouses,code'],
            'address_text' => ['nullable', 'string', 'max:1000'],
        ]);
        $warehouse = Warehouse::query()->create([
            'seller_id' => $seller->id,
            'name' => $data['name'],
            'code' => $data['code'],
            'address' => filled($data['address_text'] ?? null) ? ['text' => $data['address_text']] : null,
            'is_active' => true,
        ]);

        return response()->json(['message' => 'انبار جدید ثبت شد.', 'data' => $warehouse], 201);
    }

    public function updateWarehouse(Request $request, Warehouse $warehouse): JsonResponse
    {
        $seller = $this->seller($request);
        abort_unless($warehouse->seller_id === $seller->id, 404);
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:160'],
            'code' => ['sometimes', 'required', 'string', 'max:50', 'alpha_dash', Rule::unique('warehouses', 'code')->ignore($warehouse->id)],
            'address_text' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        if (array_key_exists('address_text', $data)) {
            $data['address'] = filled($data['address_text']) ? ['text' => $data['address_text']] : null;
            unset($data['address_text']);
        }
        $warehouse->update($data);

        return response()->json(['message' => 'انبار بروزرسانی شد.', 'data' => $warehouse->fresh()]);
    }

    public function destroyWarehouse(Request $request, Warehouse $warehouse): JsonResponse
    {
        $seller = $this->seller($request);
        abort_unless($warehouse->seller_id === $seller->id, 404);
        abort_if($warehouse->inventories()->where(fn (Builder $query) => $query->where('quantity', '>', 0)->orWhere('reserved_quantity', '>', 0))->exists(), 422, 'ابتدا موجودی و رزروهای این انبار را صفر کنید.');
        $warehouse->delete();

        return response()->json(['message' => 'انبار حذف شد.']);
    }

    public function inventories(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        $rows = Inventory::query()
            ->whereHas('offer', fn (Builder $query) => $query->where('seller_id', $seller->id))
            ->with([
                'warehouse:id,seller_id,name,code,is_active',
                'offer:id,seller_id,variant_id,price,status',
                'offer.variant:id,product_id,name,sku',
                'offer.variant.product:id,name,slug,thumbnail_path',
            ])
            ->when($request->filled('warehouse_id'), fn (Builder $query) => $query->where('warehouse_id', $request->string('warehouse_id')))
            ->orderBy('quantity')
            ->get()
            ->map(fn (Inventory $inventory) => [
                'id' => $inventory->id,
                'offer_id' => $inventory->offer_id,
                'warehouse_id' => $inventory->warehouse_id,
                'quantity' => (int) $inventory->quantity,
                'reserved_quantity' => (int) $inventory->reserved_quantity,
                'available_quantity' => $inventory->availableQuantity(),
                'low_stock_threshold' => (int) $inventory->low_stock_threshold,
                'warehouse' => $inventory->warehouse?->only(['id', 'name', 'code', 'is_active']),
                'product' => [
                    'name' => $inventory->offer?->variant?->product?->name,
                    'slug' => $inventory->offer?->variant?->product?->slug,
                    'thumbnail_path' => $inventory->offer?->variant?->product?->thumbnail_path,
                ],
                'variant' => [
                    'name' => $inventory->offer?->variant?->name,
                    'sku' => $inventory->offer?->variant?->sku,
                ],
            ]);

        return response()->json(['data' => $rows]);
    }

    public function adjustInventory(Request $request, InventoryService $inventoryService): JsonResponse
    {
        $seller = $this->seller($request);
        $data = $request->validate([
            'offer_id' => ['required', 'string', 'exists:seller_offers,id'],
            'warehouse_id' => ['required', 'string', 'exists:warehouses,id'],
            'quantity' => ['required', 'integer', 'min:0', 'max:100000000'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'reason' => ['nullable', 'string', 'max:220'],
        ]);
        $offer = SellerOffer::query()->where('seller_id', $seller->id)->findOrFail($data['offer_id']);
        $warehouse = Warehouse::query()->where('seller_id', $seller->id)->where('is_active', true)->findOrFail($data['warehouse_id']);
        $inventory = $inventoryService->adjust($offer, $warehouse, (int) $data['quantity'], $request->user(), $data['reason'] ?? 'ویرایش موجودی توسط فروشنده', 'seller-panel');
        if (array_key_exists('low_stock_threshold', $data) && $data['low_stock_threshold'] !== null) {
            $inventory->update(['low_stock_threshold' => (int) $data['low_stock_threshold']]);
        }

        return response()->json(['message' => 'موجودی انبار بروزرسانی شد.', 'data' => $inventory->fresh()]);
    }

    public function updateOffer(Request $request, SellerOffer $offer): JsonResponse
    {
        $seller = $this->seller($request);
        abort_unless($offer->seller_id === $seller->id, 404);
        $data = $request->validate([
            'price' => ['sometimes', 'integer', 'min:0', 'max:9000000000000'],
            'compare_at_price' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:9000000000000'],
            'warranty' => ['sometimes', 'nullable', 'string', 'max:190'],
            'status' => ['sometimes', Rule::in(['active', 'inactive', 'out_of_stock'])],
            'stock' => ['sometimes', 'integer', 'min:0', 'max:100000000'],
            'low_stock_threshold' => ['sometimes', 'integer', 'min:0', 'max:100000000'],
            'expected_revision' => ['sometimes', 'string', 'size:64'],
        ]);

        app(SellerOfferService::class)->update($seller, $offer, $data, (string) $request->user()->id);

        return response()->json([
            'message' => 'پیشنهاد فروش بروزرسانی شد.',
            'data' => $this->offerPayload($offer->fresh(['variant.product.brand', 'variant.product.category', 'inventories.warehouse'])),
        ]);
    }

    private function seller(Request $request): Seller
    {
        $seller = $request->user()->sellers()->where('sellers.status', 'active')->first();
        abort_unless($seller, 403, 'حساب شما به فروشنده فعالی متصل نیست.');

        return $seller;
    }

    /** @return array<string, mixed> */
    private function offerPayload(SellerOffer $offer): array
    {
        $stock = $offer->relationLoaded('inventories')
            ? $offer->inventories->sum(fn (Inventory $inventory) => $inventory->availableQuantity())
            : 0;

        return [
            'id' => $offer->id,
            'revision' => app(SellerOfferSnapshot::class)->revision($offer),
            'reserved_stock' => (int) $offer->inventories->sum('reserved_quantity'),
            'seller_sku' => $offer->seller_sku,
            'price' => (int) $offer->price,
            'compare_at_price' => $offer->compare_at_price ? (int) $offer->compare_at_price : null,
            'warranty' => $offer->warranty,
            'status' => $offer->status,
            'stock' => (int) $stock,
            'low_stock_threshold' => (int) ($offer->inventories?->max('low_stock_threshold') ?? 0),
            'seller' => $offer->seller ? $offer->seller->only(['id', 'name', 'logo_path', 'rating_average', 'rating_count', 'satisfaction_rate', 'on_time_delivery_rate', 'successful_orders', 'performance_badge']) : null,
            'product' => [
                'id' => $offer->variant?->product?->id,
                'name' => $offer->variant?->product?->name,
                'slug' => $offer->variant?->product?->slug,
                'thumbnail_path' => $offer->variant?->product?->thumbnail_path,
                'status' => $offer->variant?->product?->status,
                'brand' => $offer->variant?->product?->brand?->name,
                'category' => $offer->variant?->product?->category?->name,
            ],
            'variant' => [
                'id' => $offer->variant?->id,
                'name' => $offer->variant?->name,
                'sku' => $offer->variant?->sku,
                'attributes' => $offer->variant?->attributes,
            ],
        ];
    }

    /** @return array<string, mixed> */
    private function orderPayload(Order $order): array
    {
        return [
            'id' => $order->id,
            'number' => $order->number,
            'customer_name' => $order->customer_name,
            'mobile' => $order->mobile,
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'shipping_address' => $order->shipping_address,
            'tracking_code' => $order->tracking_code,
            'created_at' => $order->created_at?->toIso8601String(),
            'seller_total' => (int) $order->items->sum('line_total'),
            'items_count' => (int) $order->items->sum('quantity'),
            'items' => $order->items->map(fn (OrderItem $item) => [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'variant_name' => $item->variant_name,
                'sku' => $item->sku,
                'quantity' => (int) $item->quantity,
                'unit_price' => (int) $item->unit_price,
                'line_total' => (int) $item->line_total,
            ])->values(),
        ];
    }
}
