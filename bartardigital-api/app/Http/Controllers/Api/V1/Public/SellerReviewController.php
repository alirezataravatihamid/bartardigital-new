<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Seller;
use App\Models\SellerReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class SellerReviewController extends Controller
{
    public function store(Request $request, Order $order): JsonResponse
    {
        abort_unless($order->user_id === $request->user()->id, 404);

        $data = $request->validate([
            'seller_id' => ['required', 'string', 'exists:sellers,id'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'delivery_rating' => ['nullable', 'integer', 'between:1,5'],
            'packaging_rating' => ['nullable', 'integer', 'between:1,5'],
            'body' => ['nullable', 'string', 'max:3000'],
        ]);

        abort_unless($order->items()->where('seller_id', $data['seller_id'])->exists(), 422, 'این فروشنده در سفارش شما وجود ندارد.');
        abort_unless(in_array($order->status, ['shipped', 'completed'], true), 422, 'پس از ارسال سفارش می‌توانید عملکرد فروشنده را ارزیابی کنید.');

        $review = DB::transaction(function () use ($request, $order, $data): SellerReview {
            $review = SellerReview::query()->updateOrCreate(
                ['seller_id' => $data['seller_id'], 'user_id' => $request->user()->id, 'order_id' => $order->id],
                [...$data, 'status' => 'approved'],
            );
            $this->recalculate(Seller::query()->findOrFail($data['seller_id']));
            return $review;
        });

        return response()->json(['message' => 'ارزیابی فروشنده ثبت شد.', 'data' => $review]);
    }

    private function recalculate(Seller $seller): void
    {
        $approved = SellerReview::query()->where('seller_id', $seller->id)->where('status', 'approved');
        $count = (clone $approved)->count();
        $rating = $count ? (float) (clone $approved)->avg('rating') : 5.0;
        $positive = $count ? (int) (clone $approved)->where('rating', '>=', 4)->count() : 0;
        $satisfaction = $count ? round(($positive / $count) * 100, 2) : 100.0;
        $successfulOrders = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('order_items.seller_id', $seller->id)
            ->whereIn('orders.status', ['shipped', 'completed'])
            ->distinct('orders.id')
            ->count('orders.id');

        $badge = $satisfaction >= 97 ? 'عملکرد عالی' : ($satisfaction >= 92 ? 'عملکرد خوب' : ($satisfaction >= 85 ? 'عملکرد قابل قبول' : 'نیازمند بهبود'));
        $seller->update([
            'rating_average' => round($rating, 2),
            'rating_count' => $count,
            'satisfaction_rate' => $satisfaction,
            'successful_orders' => $successfulOrders,
            'performance_badge' => $badge,
        ]);
    }
}
