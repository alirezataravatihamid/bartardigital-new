<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CatalogExperienceController extends Controller
{
    public function suggestions(Request $request): JsonResponse
    {
        $query = trim((string) $request->query('q'));
        if (mb_strlen($query) < 2) {
            return response()->json(['data' => ['products' => [], 'categories' => [], 'brands' => []]]);
        }

        $products = Product::query()->published()
            ->with(['brand', 'category', 'variants.offers.inventories', 'reviews'])
            ->where(fn ($builder) => $builder
                ->where('name', 'like', "%{$query}%")
                ->orWhere('sku', 'like', "%{$query}%")
                ->orWhereJsonContains('search_keywords', $query))
            ->limit(8)->get();

        $categories = \App\Models\ProductCategory::query()
            ->where('name', 'like', "%{$query}%")
            ->limit(5)->get(['id', 'name', 'slug', 'image_path']);
        $brands = \App\Models\Brand::query()
            ->where('name', 'like', "%{$query}%")
            ->limit(5)->get(['id', 'name', 'slug', 'logo_path']);

        return response()->json([
            'data' => [
                'products' => ProductResource::collection($products)->resolve(),
                'categories' => $categories,
                'brands' => $brands,
            ],
        ]);
    }

    public function compare(Request $request): JsonResponse
    {
        $ids = array_values(array_filter(array_map('trim', explode(',', (string) $request->query('ids')))));
        abort_if(count($ids) < 2 || count($ids) > 4, 422, 'برای مقایسه بین ۲ تا ۴ محصول انتخاب کنید.');

        $products = Product::query()->published()
            ->whereIn('id', $ids)
            ->with(['brand', 'category', 'variants.offers.seller', 'variants.offers.inventories', 'reviews', 'seo'])
            ->get()->sortBy(fn (Product $product) => array_search($product->id, $ids, true))->values();

        return response()->json(['data' => ProductResource::collection($products)->resolve()]);
    }

    public function priceHistory(Product $product): JsonResponse
    {
        $points = $product->priceHistory()
            ->where('captured_at', '>=', now()->subMonths(6))
            ->oldest('captured_at')
            ->get(['price', 'compare_at_price', 'stock', 'captured_at'])
            ->map(fn ($row) => [
                'price' => (int) $row->price,
                'compare_at_price' => $row->compare_at_price ? (int) $row->compare_at_price : null,
                'stock' => (int) $row->stock,
                'captured_at' => $row->captured_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $points]);
    }
}
