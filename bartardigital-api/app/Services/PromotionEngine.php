<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Cart;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\User;
use Illuminate\Support\Collection;

final class PromotionEngine
{
    public function evaluate(Coupon $coupon, ?User $user, Cart $cart, int $subtotal): array
    {
        if (! $coupon->is_active) return $this->failed('inactive', 'این کمپین غیرفعال است.');
        if ($coupon->starts_at && $coupon->starts_at->isFuture()) return $this->failed('not_started', 'زمان استفاده از این تخفیف هنوز شروع نشده است.');
        if ($coupon->expires_at && $coupon->expires_at->isPast()) return $this->failed('expired', 'زمان استفاده از این تخفیف به پایان رسیده است.');
        if ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) return $this->failed('usage_limit', 'ظرفیت استفاده از این تخفیف تکمیل شده است.');
        if ($subtotal < (int) $coupon->minimum_amount) return $this->failed('minimum_amount', 'مبلغ سبد خرید به حداقل این تخفیف نرسیده است.');
        if ($coupon->maximum_amount !== null && $subtotal > (int) $coupon->maximum_amount) return $this->failed('maximum_amount', 'مبلغ سبد خرید از محدوده این تخفیف بیشتر است.');

        $conditions = $coupon->conditions ?? [];
        $items = $cart->items;
        $quantity = (int) $items->sum('quantity');
        if ($quantity < (int) $coupon->minimum_items) return $this->failed('minimum_items', 'تعداد کالاهای سبد برای این تخفیف کافی نیست.');

        $audience = $this->audienceFailure($conditions, $user);
        if ($audience !== null) return $audience;

        if (($conditions['first_order_only'] ?? false) && (! $user || $user->orders()->exists())) {
            return $this->failed('first_order_only', 'این تخفیف فقط برای اولین سفارش قابل استفاده است.');
        }

        if ($coupon->usage_limit_per_user && $user) {
            $count = CouponUsage::query()->where('coupon_id', $coupon->id)->where('user_id', $user->id)->count();
            if ($count >= $coupon->usage_limit_per_user) return $this->failed('user_usage_limit', 'سقف استفاده شما از این تخفیف تکمیل شده است.');
        }

        $requiredFailure = $this->requiredItemsFailure($conditions, $items);
        if ($requiredFailure !== null) return $requiredFailure;

        $eligible = $items->filter(fn ($item) => $this->eligibleLine($item, $conditions));
        if (($coupon->scope === 'eligible_items' || $coupon->scope === 'bundle') && $eligible->isEmpty()) {
            return $this->failed('no_eligible_items', 'کالای مشمول این تخفیف در سبد وجود ندارد.');
        }

        $base = match ($coupon->scope) {
            'eligible_items' => $this->lineTotal($eligible),
            'bundle' => $this->bundleBase($items, $eligible, $conditions),
            default => $subtotal,
        };
        if ($base <= 0) return $this->failed('zero_base', 'مبلغ مشمول تخفیف صفر است.');

        $discount = match ($coupon->type) {
            'fixed' => (int) $coupon->amount,
            'fixed_total' => max(0, $base - (int) $coupon->amount),
            default => (int) floor($base * ((int) $coupon->amount / 100)),
        };
        if ($coupon->maximum_discount !== null) $discount = min($discount, (int) $coupon->maximum_discount);
        $discount = min($base, max(0, $discount));
        if ($discount <= 0) return $this->failed('zero_discount', 'این کمپین برای سبد فعلی تخفیفی ایجاد نمی‌کند.');

        return [
            'eligible' => true,
            'discount' => $discount,
            'base' => $base,
            'code' => $coupon->code,
            'name' => $coupon->name,
            'label' => $coupon->public_label ?: $coupon->name,
            'scope' => $coupon->scope,
            'type' => $coupon->type,
            'is_stackable' => (bool) $coupon->is_stackable,
            'coupon_id' => $coupon->id,
            'reason' => null,
            'reason_code' => null,
        ];
    }

    public function resolve(Cart $cart, ?User $user, ?Coupon $enteredCoupon, int $subtotal): array
    {
        $automatic = Coupon::query()
            ->where('application_mode', 'automatic')
            ->where('is_active', true)
            ->orderBy('priority')
            ->get()
            ->map(fn (Coupon $coupon) => ['coupon' => $coupon, 'result' => $this->evaluate($coupon, $user, $cart, $subtotal)])
            ->filter(fn (array $row) => $row['result']['eligible'])
            ->values();

        $entered = $enteredCoupon ? $this->evaluate($enteredCoupon, $user, $cart, $subtotal) : null;
        if ($enteredCoupon && ! $entered['eligible']) return ['ok' => false, 'error' => $entered['reason'], 'applied' => [], 'discount_total' => 0];

        $applied = collect();
        if ($enteredCoupon) {
            $applied->push(['coupon' => $enteredCoupon, 'result' => $entered]);
            if ($enteredCoupon->is_stackable) {
                $automatic->filter(fn (array $row) => $row['coupon']->is_stackable)->each(fn (array $row) => $applied->push($row));
            }
        } else {
            $stackable = $automatic->filter(fn (array $row) => $row['coupon']->is_stackable);
            $bestExclusive = $automatic->reject(fn (array $row) => $row['coupon']->is_stackable)->sortByDesc(fn (array $row) => $row['result']['discount'])->first();
            if ($bestExclusive) $applied->push($bestExclusive);
            $stackable->each(fn (array $row) => $applied->push($row));
        }

        $remaining = $subtotal;
        $normalized = collect();
        foreach ($applied as $row) {
            if ($remaining <= 0) break;
            $awarded = min($remaining, (int) $row['result']['discount']);
            if ($awarded <= 0) continue;
            $row['discount'] = $awarded;
            $normalized->push($row);
            $remaining -= $awarded;
        }
        $discountTotal = $subtotal - $remaining;
        $breakdown = $normalized->map(fn (array $row) => [
            'coupon_id' => $row['coupon']->id,
            'code' => $row['coupon']->code,
            'name' => $row['coupon']->name,
            'label' => $row['result']['label'],
            'discount' => (int) $row['discount'],
            'scope' => $row['coupon']->scope,
            'application_mode' => $row['coupon']->application_mode,
        ])->values()->all();

        return ['ok' => true, 'error' => null, 'applied' => $normalized, 'discount_total' => $discountTotal, 'breakdown' => $breakdown];
    }

    public function storefrontSuggestions(Cart $cart, ?User $user, int $subtotal): array
    {
        return Coupon::query()
            ->where('show_in_storefront', true)
            ->where('is_active', true)
            ->where(function ($query): void {
                $query->whereNull('starts_at')->orWhere('starts_at', '<=', now());
            })
            ->where(function ($query): void {
                $query->whereNull('expires_at')->orWhere('expires_at', '>=', now());
            })
            ->orderBy('priority')
            ->limit(20)
            ->get()
            ->map(function (Coupon $coupon) use ($cart, $user, $subtotal): array {
                $result = $this->evaluate($coupon, $user, $cart, $subtotal);
                return [
                    'id' => $coupon->id,
                    'code' => $coupon->application_mode === 'code' ? $coupon->code : null,
                    'name' => $coupon->name,
                    'label' => $coupon->public_label ?: $coupon->name,
                    'scope' => $coupon->scope,
                    'application_mode' => $coupon->application_mode,
                    'eligible' => $result['eligible'],
                    'discount' => (int) ($result['discount'] ?? 0),
                    'reason' => $result['reason'] ?? null,
                    'conditions' => [
                        'required_product_ids' => $coupon->conditions['required_product_ids'] ?? [],
                        'required_category_ids' => $coupon->conditions['required_category_ids'] ?? [],
                        'discount_product_ids' => $coupon->conditions['discount_product_ids'] ?? [],
                    ],
                ];
            })->values()->all();
    }

    private function audienceFailure(array $conditions, ?User $user): ?array
    {
        if (($conditions['user_ids'] ?? []) !== [] && (! $user || ! in_array($user->id, $conditions['user_ids'], true))) {
            return $this->failed('user', 'این تخفیف برای حساب شما تعریف نشده است.');
        }
        if (($conditions['role_ids'] ?? []) !== [] && (! $user || ! $user->roles()->whereIn('roles.id', $conditions['role_ids'])->exists())) {
            return $this->failed('role', 'این تخفیف برای گروه دسترسی حساب شما فعال نیست.');
        }
        if (($conditions['customer_group_ids'] ?? []) !== [] && (! $user || ! $user->customerGroups()->where('customer_groups.is_active', true)->whereIn('customer_groups.id', $conditions['customer_group_ids'])->exists())) {
            return $this->failed('customer_group', 'این تخفیف برای گروه مشتری شما فعال نیست.');
        }
        return null;
    }

    private function requiredItemsFailure(array $conditions, Collection $items): ?array
    {
        $productQuantities = $items->groupBy(fn ($item) => $item->offer->variant->product->id)->map(fn (Collection $rows) => (int) $rows->sum('quantity'));
        foreach (($conditions['required_product_ids'] ?? []) as $productId) {
            $minimum = max(1, (int) (($conditions['required_product_quantities'] ?? [])[$productId] ?? 1));
            if ((int) $productQuantities->get($productId, 0) < $minimum) return $this->failed('required_products', 'برای فعال شدن این تخفیف باید کالاهای مکمل مشخص‌شده هم در سبد باشند.');
        }
        $categories = $items->pluck('offer.variant.product.category_id')->filter()->unique()->all();
        foreach (($conditions['required_category_ids'] ?? []) as $categoryId) {
            if (! in_array($categoryId, $categories, true)) return $this->failed('required_categories', 'برای فعال شدن این تخفیف باید از دسته‌های مکمل مشخص‌شده هم خرید کنید.');
        }
        return null;
    }

    private function eligibleLine($item, array $conditions): bool
    {
        $product = $item->offer->variant->product;
        $sellerId = $item->offer->seller_id;
        $includeDimensions = [
            'product_ids' => $product->id,
            'category_ids' => $product->category_id,
            'brand_ids' => $product->brand_id,
            'seller_ids' => $sellerId,
        ];
        foreach ($includeDimensions as $key => $value) {
            $allowed = $conditions[$key] ?? [];
            if ($allowed !== [] && ! in_array($value, $allowed, true)) return false;
        }
        $excludeDimensions = [
            'exclude_product_ids' => $product->id,
            'exclude_category_ids' => $product->category_id,
            'exclude_brand_ids' => $product->brand_id,
            'exclude_seller_ids' => $sellerId,
        ];
        foreach ($excludeDimensions as $key => $value) {
            if (in_array($value, $conditions[$key] ?? [], true)) return false;
        }
        return true;
    }

    private function bundleBase(Collection $items, Collection $eligible, array $conditions): int
    {
        $targets = $conditions['discount_product_ids'] ?? [];
        if ($targets === []) $targets = $conditions['required_product_ids'] ?? [];
        if ($targets === []) return $this->lineTotal($eligible);
        return $this->lineTotal($items->filter(fn ($item) => in_array($item->offer->variant->product->id, $targets, true)));
    }

    private function lineTotal(Collection $items): int
    {
        return (int) $items->sum(fn ($item) => ((int) $item->offer->price + (int) $item->warranty_price) * (int) $item->quantity);
    }

    private function failed(string $code, string $reason): array
    {
        return ['eligible' => false, 'discount' => 0, 'base' => 0, 'reason_code' => $code, 'reason' => $reason];
    }
}
