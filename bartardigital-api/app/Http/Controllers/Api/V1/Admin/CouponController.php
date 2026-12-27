<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class CouponController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Coupon::query()->orderBy('priority')->latest()->paginate(50));
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(['data' => Coupon::query()->create($this->data($request))], 201);
    }

    public function update(Request $request, Coupon $coupon): JsonResponse
    {
        $coupon->update($this->data($request, true, $coupon));
        return response()->json(['data' => $coupon->fresh()]);
    }

    public function destroy(Coupon $coupon): JsonResponse
    {
        $coupon->delete();
        return response()->json(['message' => 'کد تخفیف حذف شد.']);
    }

    private function data(Request $request, bool $updating = false, ?Coupon $coupon = null): array
    {
        if ($request->input('application_mode', $coupon?->application_mode ?? 'code') === 'automatic' && trim((string) $request->input('code', $coupon?->code ?? '')) === '') {
            $request->merge(['code' => 'AUTO-'.Str::upper(Str::random(12))]);
        }

        return $request->validate([
            'code' => [$updating ? 'sometimes' : 'required', 'string', 'max:80', Rule::unique('coupons', 'code')->ignore($coupon?->id)],
            'name' => [$updating ? 'sometimes' : 'required', 'string', 'max:160'],
            'public_label' => ['nullable', 'string', 'max:220'],
            'type' => ['sometimes', Rule::in(['percent', 'fixed', 'fixed_total'])],
            'scope' => ['sometimes', Rule::in(['cart', 'eligible_items', 'bundle'])],
            'application_mode' => ['sometimes', Rule::in(['code', 'automatic'])],
            'priority' => ['sometimes', 'integer', 'min:1', 'max:10000'],
            'is_stackable' => ['sometimes', 'boolean'],
            'show_in_storefront' => ['sometimes', 'boolean'],
            'amount' => [$updating ? 'sometimes' : 'required', 'integer', 'min:0'],
            'minimum_amount' => ['sometimes', 'integer', 'min:0'],
            'maximum_amount' => ['nullable', 'integer', 'min:0', 'gte:minimum_amount'],
            'minimum_items' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'maximum_discount' => ['nullable', 'integer', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'usage_limit_per_user' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['sometimes', 'boolean'],
            'conditions' => ['nullable', 'array'],
            'conditions.user_ids' => ['sometimes', 'array'],
            'conditions.user_ids.*' => ['string', 'exists:users,id'],
            'conditions.role_ids' => ['sometimes', 'array'],
            'conditions.role_ids.*' => ['string', 'exists:roles,id'],
            'conditions.customer_group_ids' => ['sometimes', 'array'],
            'conditions.customer_group_ids.*' => ['string', 'exists:customer_groups,id'],
            'conditions.product_ids' => ['sometimes', 'array'],
            'conditions.product_ids.*' => ['string', 'exists:products,id'],
            'conditions.category_ids' => ['sometimes', 'array'],
            'conditions.category_ids.*' => ['string', 'exists:product_categories,id'],
            'conditions.brand_ids' => ['sometimes', 'array'],
            'conditions.brand_ids.*' => ['string', 'exists:brands,id'],
            'conditions.seller_ids' => ['sometimes', 'array'],
            'conditions.seller_ids.*' => ['string', 'exists:sellers,id'],
            'conditions.exclude_product_ids' => ['sometimes', 'array'],
            'conditions.exclude_product_ids.*' => ['string', 'exists:products,id'],
            'conditions.exclude_category_ids' => ['sometimes', 'array'],
            'conditions.exclude_category_ids.*' => ['string', 'exists:product_categories,id'],
            'conditions.exclude_brand_ids' => ['sometimes', 'array'],
            'conditions.exclude_brand_ids.*' => ['string', 'exists:brands,id'],
            'conditions.exclude_seller_ids' => ['sometimes', 'array'],
            'conditions.exclude_seller_ids.*' => ['string', 'exists:sellers,id'],
            'conditions.required_product_ids' => ['sometimes', 'array'],
            'conditions.required_product_ids.*' => ['string', 'exists:products,id'],
            'conditions.required_product_quantities' => ['sometimes', 'array'],
            'conditions.required_product_quantities.*' => ['integer', 'min:1', 'max:10000'],
            'conditions.required_category_ids' => ['sometimes', 'array'],
            'conditions.required_category_ids.*' => ['string', 'exists:product_categories,id'],
            'conditions.discount_product_ids' => ['sometimes', 'array'],
            'conditions.discount_product_ids.*' => ['string', 'exists:products,id'],
            'conditions.first_order_only' => ['sometimes', 'boolean'],
        ]);
    }
}
