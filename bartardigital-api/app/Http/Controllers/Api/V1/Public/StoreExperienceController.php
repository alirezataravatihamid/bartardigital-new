<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\SellerReturnRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;

final class StoreExperienceController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $data = Cache::remember('public.store-experience.v10', now()->addMinutes(10), function (): array {
            $paidOrders = Order::query()->where('payment_status', 'paid')->count();
            $returnRequests = SellerReturnRequest::query()->count();
            $returnFreeRate = $paidOrders > 0
                ? max(0, min(100, round((1 - min($returnRequests, $paidOrders) / $paidOrders) * 100, 1)))
                : 100.0;

            $returningCustomers = User::query()->whereHas(
                'orders',
                fn ($query) => $query->where('payment_status', 'paid'),
                '>=',
                2,
            )->count();

            return [
                'years' => now()->diffInYears('2016-11-21'),
                'users' => User::query()->where('is_active', true)->count(),
                'products' => Product::query()->published()->count(),
                'successful_orders' => $paidOrders,
                'return_free_rate' => $returnFreeRate,
                'returning_customers' => $returningCustomers,
                'approved_reviews' => ProductReview::query()->where('status', 'approved')->count(),
            ];
        });

        return response()->json(['data' => $data]);
    }
}
