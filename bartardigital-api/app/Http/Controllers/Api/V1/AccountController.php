<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\CustomerAddress;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\SellerReturnRequest;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class AccountController extends Controller
{
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user->id)],
            'mobile' => ['nullable', 'string', 'max:20', Rule::unique('users', 'mobile')->ignore($user->id)],
        ]);
        $user->update($data);

        return response()->json([
            'message' => 'اطلاعات حساب بروزرسانی شد.',
            'data' => $user->only(['id', 'name', 'email', 'mobile']),
        ]);
    }

    public function orders(Request $request): JsonResponse
    {
        return response()->json(
            Order::query()
                ->where('user_id', $request->user()->id)
                ->with(['items.seller:id,name,logo_path,rating_average,rating_count,satisfaction_rate,performance_badge', 'shippingMethod'])
                ->latest()
                ->paginate(20),
        );
    }

    public function addresses(Request $request): JsonResponse
    {
        return response()->json([
            'data' => CustomerAddress::query()
                ->where('user_id', $request->user()->id)
                ->orderByDesc('is_default')
                ->latest()
                ->get(),
        ]);
    }

    public function storeAddress(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['nullable', 'string', 'max:80'],
            'recipient_name' => ['required', 'string', 'max:150'],
            'mobile' => ['required', 'string', 'max:30'],
            'province' => ['required', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'address' => ['required', 'string'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'postal_code' => ['nullable', 'string', 'max:20'],
            'national_id' => ['nullable', 'string', 'max:20'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        if ($data['is_default'] ?? false) {
            CustomerAddress::query()
                ->where('user_id', $request->user()->id)
                ->update(['is_default' => false]);
        }

        $address = CustomerAddress::query()->create([
            ...$data,
            'user_id' => $request->user()->id,
        ]);

        return response()->json(['data' => $address], 201);
    }

    public function destroyAddress(Request $request, CustomerAddress $address): JsonResponse
    {
        abort_unless($address->user_id === $request->user()->id, 404);
        $address->delete();

        return response()->json(['message' => 'آدرس حذف شد.']);
    }

    public function wishlist(Request $request): JsonResponse
    {
        $products = Product::query()
            ->whereHas('wishlistedBy', fn ($query) => $query->where('users.id', $request->user()->id))
            ->with(['brand', 'category', 'variants.offers.seller', 'variants.offers.inventories'])
            ->get();

        return response()->json([
            'data' => ProductResource::collection($products)->resolve($request),
        ]);
    }

    public function toggleWishlist(Request $request, Product $product): JsonResponse
    {
        $exists = $request->user()->wishlistProducts()->where('products.id', $product->id)->exists();
        $exists
            ? $request->user()->wishlistProducts()->detach($product->id)
            : $request->user()->wishlistProducts()->attach($product->id);

        return response()->json(['active' => ! $exists]);
    }
    public function returnRequests(Request $request): JsonResponse
    {
        return response()->json([
            'data' => SellerReturnRequest::query()
                ->where('user_id', $request->user()->id)
                ->with(['order:id,number,status', 'orderItem:id,product_name,variant_name,quantity,line_total', 'seller:id,name,logo_path'])
                ->latest()
                ->get(),
        ]);
    }

    public function storeReturnRequest(Request $request, OrderItem $orderItem): JsonResponse
    {
        $order = $orderItem->order()->firstOrFail();
        abort_unless($order->user_id === $request->user()->id, 404);
        abort_unless($orderItem->seller_id, 422, 'برای این قلم فروشنده مشخص نشده است.');
        abort_if(SellerReturnRequest::query()->where('order_item_id', $orderItem->id)->whereNotIn('status', ['rejected', 'refunded'])->exists(), 422, 'برای این کالا قبلا درخواست مرجوعی فعال ثبت شده است.');
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:3000'],
        ]);
        $row = SellerReturnRequest::query()->create([
            ...$data,
            'seller_id' => $orderItem->seller_id,
            'order_id' => $order->id,
            'order_item_id' => $orderItem->id,
            'user_id' => $request->user()->id,
            'status' => 'requested',
        ]);
        return response()->json(['message' => 'درخواست مرجوعی ثبت شد.', 'data' => $row], 201);
    }

}
