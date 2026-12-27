<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Coupon;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PromotionController extends Controller
{
    public function product(Request $request, Product $product): JsonResponse
    {
        abort_unless($product->status === 'published' && (! $product->published_at || $product->published_at->lte(now())), 404);

        $campaigns = Coupon::query()
            ->where('scope', 'bundle')
            ->where('show_in_storefront', true)
            ->where('is_active', true)
            ->where(fn ($query) => $query->whereNull('starts_at')->orWhere('starts_at', '<=', now()))
            ->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>=', now()))
            ->orderBy('priority')
            ->limit(100)
            ->get()
            ->filter(function (Coupon $coupon) use ($product): bool {
                $conditions = $coupon->conditions ?? [];
                $required = array_values(array_filter((array) ($conditions['required_product_ids'] ?? [])));
                $discounted = array_values(array_filter((array) ($conditions['discount_product_ids'] ?? [])));
                return in_array($product->id, array_unique([...$required, ...$discounted]), true);
            })
            ->take(6)
            ->values();

        $productIds = $campaigns->flatMap(function (Coupon $coupon): array {
            $conditions = $coupon->conditions ?? [];
            return [...(array) ($conditions['required_product_ids'] ?? []), ...(array) ($conditions['discount_product_ids'] ?? [])];
        })->filter()->unique()->values();

        $products = Product::query()
            ->published()
            ->whereIn('id', $productIds)
            ->with(['brand', 'category', 'variants.offers.seller', 'variants.offers.inventories', 'reviews'])
            ->get()
            ->keyBy('id');

        $data = $campaigns->map(function (Coupon $coupon) use ($products, $request): array {
            $conditions = $coupon->conditions ?? [];
            $required = array_values(array_filter((array) ($conditions['required_product_ids'] ?? [])));
            $discounted = array_values(array_filter((array) ($conditions['discount_product_ids'] ?? [])));
            $ids = array_values(array_unique([...$required, ...$discounted]));
            $items = collect($ids)->map(fn ($id) => $products->get($id))->filter()->map(
                fn (Product $row) => (new ProductResource($row))->resolve($request),
            )->values();

            return [
                'id' => $coupon->id,
                'name' => $coupon->name,
                'label' => $coupon->public_label ?: $coupon->name,
                'code' => $coupon->application_mode === 'code' ? $coupon->code : null,
                'application_mode' => $coupon->application_mode,
                'type' => $coupon->type,
                'amount' => (int) $coupon->amount,
                'maximum_discount' => $coupon->maximum_discount !== null ? (int) $coupon->maximum_discount : null,
                'required_product_ids' => $required,
                'discount_product_ids' => $discounted,
                'required_product_quantities' => (array) ($conditions['required_product_quantities'] ?? []),
                'products' => $items,
            ];
        })->filter(fn (array $row) => count($row['products']) >= 2)->values();

        return response()->json(['data' => $data]);
    }
}
