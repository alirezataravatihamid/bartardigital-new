<?php

declare(strict_types=1);

namespace App\Services\Reporting;

use App\Models\Inventory;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Seller;
use App\Models\SellerOffer;
use App\Models\SellerReturnRequest;
use App\Models\SellerSettlement;
use Illuminate\Support\Facades\DB;

final class BusinessIntelligenceService
{
    public function dashboard(int $days = 30): array
    {
        $days = min(365, max(7, $days));
        $from = now()->subDays($days - 1)->startOfDay();
        $previousFrom = $from->copy()->subDays($days);
        $previousTo = $from->copy()->subSecond();

        $allPeriodOrders = Order::query()->where('created_at', '>=', $from);
        $paid = Order::query()->where('payment_status', 'paid');
        $period = (clone $paid)->where('created_at', '>=', $from);
        $previous = (clone $paid)->whereBetween('created_at', [$previousFrom, $previousTo]);

        $sales = (int) (clone $period)->sum('grand_total');
        $previousSales = (int) (clone $previous)->sum('grand_total');
        $orders = (int) (clone $period)->count();
        $allOrders = (int) (clone $allPeriodOrders)->count();
        $discounts = (int) (clone $period)->sum('discount_total');
        $shipping = (int) (clone $period)->sum('shipping_total');
        $wallet = (int) (clone $period)->sum('wallet_total');

        $paidItems = OrderItem::query()->whereHas('order', fn ($q) => $q->where('payment_status', 'paid')->where('created_at', '>=', $from));
        $allPaidItemRows = (int) (clone $paidItems)->count();
        $trackedCostRows = (int) (clone $paidItems)->whereNotNull('cost_unit_price')->count();
        $trackedRevenue = (int) (clone $paidItems)->whereNotNull('cost_unit_price')->sum(DB::raw('unit_price * quantity'));
        $trackedCost = (int) (clone $paidItems)->whereNotNull('cost_unit_price')->sum(DB::raw('cost_unit_price * quantity'));
        $unitsSold = (int) (clone $paidItems)->sum('quantity');
        $warrantyRevenue = (int) (clone $paidItems)->sum(DB::raw('COALESCE(warranty_price, 0) * quantity'));

        $registeredCustomers = (int) (clone $period)->whereNotNull('user_id')->distinct('user_id')->count('user_id');
        $guestCustomers = (int) (clone $period)->whereNull('user_id')->whereNotNull('mobile')->distinct('mobile')->count('mobile');

        $daily = Order::query()
            ->selectRaw('DATE(created_at) day, COUNT(*) orders_count, SUM(CASE WHEN payment_status = ? THEN grand_total ELSE 0 END) sales', ['paid'])
            ->where('created_at', '>=', $from)->groupBy('day')->orderBy('day')->get();

        $topProducts = OrderItem::query()
            ->selectRaw('product_name, sku, SUM(quantity) units, SUM(line_total) revenue')
            ->whereHas('order', fn ($q) => $q->where('payment_status', 'paid')->where('created_at', '>=', $from))
            ->groupBy('product_name', 'sku')->orderByDesc('revenue')->limit(12)->get();

        $sellerRows = OrderItem::query()
            ->selectRaw('seller_id, SUM(quantity) units, SUM(line_total) revenue')
            ->whereNotNull('seller_id')
            ->whereHas('order', fn ($q) => $q->where('payment_status', 'paid')->where('created_at', '>=', $from))
            ->groupBy('seller_id')->orderByDesc('revenue')->limit(10)->get();
        $sellerNames = Seller::query()->whereIn('id', $sellerRows->pluck('seller_id'))->pluck('name', 'id');

        $inventoryRetailValue = SellerOffer::query()->join('inventories', 'inventories.offer_id', '=', 'seller_offers.id')
            ->sum(DB::raw('seller_offers.price * GREATEST(inventories.quantity - inventories.reserved_quantity, 0)'));
        $inventoryCostValue = SellerOffer::query()
            ->join('inventories', 'inventories.offer_id', '=', 'seller_offers.id')
            ->join('product_variants', 'product_variants.id', '=', 'seller_offers.variant_id')
            ->join('products', 'products.id', '=', 'product_variants.product_id')
            ->sum(DB::raw('COALESCE(products.buy_price, 0) * GREATEST(inventories.quantity - inventories.reserved_quantity, 0)'));

        $lowStock = Inventory::query()->whereRaw('(quantity - reserved_quantity) <= low_stock_threshold')->count();
        $outOfStock = SellerOffer::query()->whereDoesntHave('inventories', fn ($q) => $q->whereRaw('(quantity - reserved_quantity) > 0'))->count();
        $autoPricing = Product::query()->where('auto_pricing_enabled', true)->count();

        $paymentMethods = Order::query()->selectRaw('COALESCE(payment_method, ?) method, COUNT(*) count, SUM(grand_total) amount', ['unknown'])
            ->where('payment_status', 'paid')->where('created_at', '>=', $from)->groupBy('payment_method')->orderByDesc('amount')->get();

        $orderStatuses = Order::query()->selectRaw('status, COUNT(*) count, SUM(grand_total) amount')
            ->where('created_at', '>=', $from)->groupBy('status')->orderByDesc('count')->get();

        $settlementStatuses = SellerSettlement::query()->selectRaw('status, COUNT(*) count, SUM(net_amount) amount')
            ->where('created_at', '>=', $from)->groupBy('status')->orderByDesc('amount')->get();

        $cancelledAmount = (int) Order::query()->where('status', 'cancelled')->where('created_at', '>=', $from)->sum('grand_total');
        $refundedAmount = (int) Order::query()->where('status', 'refunded')->where('created_at', '>=', $from)->sum('grand_total');
        $pendingSettlementAmount = (int) SellerSettlement::query()->whereIn('status', ['pending', 'approved'])->sum('net_amount');
        $paidSettlementAmount = (int) SellerSettlement::query()->where('status', 'paid')->where('paid_at', '>=', $from)->sum('net_amount');
        $returnRequests = (int) SellerReturnRequest::query()->where('created_at', '>=', $from)->count();

        return [
            'period_days' => $days,
            'sales' => $sales,
            'sales_growth_percent' => $previousSales > 0 ? round((($sales - $previousSales) / $previousSales) * 100, 1) : null,
            'orders' => $orders,
            'all_orders' => $allOrders,
            'payment_success_rate' => $allOrders > 0 ? round(($orders / $allOrders) * 100, 1) : 0,
            'average_order_value' => $orders > 0 ? (int) round($sales / $orders) : 0,
            'unique_customers' => $registeredCustomers + $guestCustomers,
            'units_sold' => $unitsSold,
            'discounts' => $discounts,
            'shipping_income' => $shipping,
            'wallet_usage' => $wallet,
            'warranty_revenue' => $warrantyRevenue,
            'cancelled_amount' => $cancelledAmount,
            'refunded_amount' => $refundedAmount,
            'refunds_or_cancelled' => Order::query()->whereIn('status', ['cancelled', 'refunded'])->where('created_at', '>=', $from)->count(),
            'tracked_product_revenue' => $trackedRevenue,
            'tracked_cost' => $trackedCost,
            'estimated_gross_margin' => max(0, $trackedRevenue - $trackedCost),
            'cost_coverage_percent' => $allPaidItemRows > 0 ? round(($trackedCostRows / $allPaidItemRows) * 100, 1) : 0,
            'inventory_value' => (int) $inventoryRetailValue,
            'inventory_cost_value' => (int) $inventoryCostValue,
            'inventory_potential_margin' => max(0, (int) $inventoryRetailValue - (int) $inventoryCostValue),
            'low_stock' => (int) $lowStock,
            'out_of_stock_offers' => (int) $outOfStock,
            'auto_pricing_products' => (int) $autoPricing,
            'pending_settlement_amount' => $pendingSettlementAmount,
            'paid_settlement_amount' => $paidSettlementAmount,
            'return_requests' => $returnRequests,
            'daily' => $daily,
            'top_products' => $topProducts,
            'top_sellers' => $sellerRows->map(fn ($row) => ['seller_id' => $row->seller_id, 'seller_name' => $sellerNames[$row->seller_id] ?? 'فروشنده', 'units' => (int) $row->units, 'revenue' => (int) $row->revenue])->values(),
            'payment_methods' => $paymentMethods,
            'order_statuses' => $orderStatuses,
            'settlement_statuses' => $settlementStatuses,
        ];
    }
}
