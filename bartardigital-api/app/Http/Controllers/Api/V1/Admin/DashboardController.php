<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\CmsContent;
use App\Models\CmsContentLike;
use App\Models\CmsContentView;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Seller;
use App\Models\SellerSettlement;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

final class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $today = Order::query()->whereDate('created_at', today());
        $month = Order::query()->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()]);
        $paidMonth = (clone $month)->where('payment_status', 'paid');
        $monthItems = OrderItem::query()->whereHas('order', fn ($q) => $q->where('payment_status', 'paid')->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()]));
        $trackedRevenue = (int) (clone $monthItems)->whereNotNull('cost_unit_price')->sum(DB::raw('unit_price * quantity'));
        $trackedCost = (int) (clone $monthItems)->whereNotNull('cost_unit_price')->sum(DB::raw('cost_unit_price * quantity'));

        $authorActivity = function (string $period): array {
            $from = $period === 'day' ? now()->startOfDay() : now()->startOfMonth();
            return CmsContent::query()
                ->selectRaw('author_id, COUNT(*) contents_count')
                ->whereNotNull('author_id')->where('updated_at', '>=', $from)
                ->groupBy('author_id')->orderByDesc('contents_count')->limit(8)->get()
                ->map(function ($row): array {
                    $author = User::query()->find($row->author_id);
                    return ['author_id' => $row->author_id, 'name' => $author?->name ?? 'نویسنده', 'contents_count' => (int) $row->contents_count];
                })->values()->all();
        };

        return response()->json(['data' => [
            'sales_today' => (int) (clone $today)->where('payment_status', 'paid')->sum('grand_total'),
            'sales_month' => (int) (clone $paidMonth)->sum('grand_total'),
            'orders_today' => (clone $today)->count(),
            'pending_orders' => Order::query()->whereIn('status', ['pending_payment', 'processing'])->count(),
            'products' => Product::query()->count(),
            'published_products' => Product::query()->where('status', 'published')->count(),
            'products_trash' => Product::onlyTrashed()->count(),
            'customers' => User::query()->count(),
            'sellers' => Seller::query()->count(),
            'posts' => CmsContent::query()->count(),
            'posts_trash' => CmsContent::onlyTrashed()->count(),
            'low_stock' => Inventory::query()->whereRaw('(quantity - reserved_quantity) <= low_stock_threshold')->count(),
            'gross_margin_month' => max(0, $trackedRevenue - $trackedCost),
            'discounts_month' => (int) (clone $paidMonth)->sum('discount_total'),
            'shipping_income_month' => (int) (clone $paidMonth)->sum('shipping_total'),
            'pending_settlements' => (int) SellerSettlement::query()->whereIn('status', ['pending', 'approved'])->sum('net_amount'),
            'content_views_today' => CmsContentView::query()->where('viewed_at', '>=', now()->startOfDay())->count(),
            'content_views_month' => CmsContentView::query()->where('viewed_at', '>=', now()->startOfMonth())->count(),
            'content_likes_today' => CmsContentLike::query()->where('liked_at', '>=', now()->startOfDay())->count(),
            'content_likes_month' => CmsContentLike::query()->where('liked_at', '>=', now()->startOfMonth())->count(),
            'active_authors_day' => $authorActivity('day'),
            'active_authors_month' => $authorActivity('month'),
            'recent_orders' => Order::query()->withCount('items')->latest()->limit(8)->get(),
            'sales_chart' => Order::query()->selectRaw('DATE(created_at) day, SUM(CASE WHEN payment_status = ? THEN grand_total ELSE 0 END) total, COUNT(*) orders_count', ['paid'])->where('created_at', '>=', now()->subDays(29)->startOfDay())->groupBy('day')->orderBy('day')->get(),
            'content_chart' => CmsContentView::query()->selectRaw('DATE(viewed_at) day, COUNT(*) views')->where('viewed_at', '>=', now()->subDays(29)->startOfDay())->groupBy('day')->orderBy('day')->get(),
            'top_products_month' => OrderItem::query()->selectRaw('product_name, SUM(quantity) units, SUM(line_total) revenue')->whereHas('order', fn ($q) => $q->where('payment_status', 'paid')->where('created_at', '>=', now()->startOfMonth()))->groupBy('product_name')->orderByDesc('revenue')->limit(6)->get(),
        ]]);
    }
}
