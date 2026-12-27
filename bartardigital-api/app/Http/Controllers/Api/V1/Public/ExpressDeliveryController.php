<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductCardResource;
use App\Models\Product;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

final class ExpressDeliveryController extends Controller
{
    public function __construct(private SettingsService $settings) {}

    public function __invoke(Request $request): JsonResponse
    {
        $config = $this->settings->group('delivery');
        $enabled = (bool) ($config['delivery.express3h.enabled'] ?? false);
        $province = $this->normalize((string) $request->query('province', ''));
        $city = $this->normalize((string) $request->query('city', ''));
        $locations = is_array($config['delivery.express3h.locations'] ?? null) ? $config['delivery.express3h.locations'] : [];

        $available = $enabled && $city !== '' && collect($locations)->contains(function ($row) use ($province, $city): bool {
            if (! is_array($row)) return false;
            $configuredProvince = $this->normalize((string) ($row['province'] ?? ''));
            $cities = collect((array) ($row['cities'] ?? []))->map(fn ($value) => $this->normalize((string) $value));
            $provinceMatches = $configuredProvince === '' || $province === '' || $configuredProvince === $province;
            return $provinceMatches && $cities->contains($city);
        });

        if (! $available) {
            return response()->json(['data' => [
                'available' => false,
                'province' => $province ?: null,
                'city' => $city ?: null,
                'products' => [],
            ]]);
        }

        $limit = min(16, max(4, (int) ($config['delivery.express3h.max_items'] ?? 10)));
        $configuredIds = array_values(array_filter(array_map('strval', (array) ($config['delivery.express3h.product_ids'] ?? []))));

        $query = Product::query()
            ->select([
                'id', 'category_id', 'brand_id', 'name', 'slug', 'thumbnail_path', 'badge_text', 'status', 'is_featured',
                'sale_starts_at', 'sale_ends_at', 'sale_countdown_enabled', 'published_at',
            ])
            ->published()
            ->whereHas('variants.offers.inventories', fn ($inventory) => $inventory->whereRaw('(quantity - reserved_quantity) > 0'))
            ->with([
                'brand:id,name,slug,logo_path',
                'category:id,name,slug,image_path',
                'variants' => fn ($q) => $q->where('is_active', true)->select(['id', 'product_id']),
                'variants.offers' => fn ($q) => $q->where('status', 'active')->select(['id', 'seller_id', 'variant_id', 'price', 'compare_at_price', 'status']),
                'variants.offers.inventories' => fn ($q) => $q->select(['id', 'offer_id', 'quantity', 'reserved_quantity']),
            ])
            ->withCount(['reviews as approved_reviews_count' => fn ($q) => $q->where('status', 'approved')])
            ->withAvg(['reviews as approved_rating_average' => fn ($q) => $q->where('status', 'approved')], 'rating');

        if ($configuredIds !== []) {
            $query->whereIn('id', $configuredIds);
        } else {
            $query->orderByDesc('is_featured')->latest('published_at');
        }

        /** @var Collection<int, Product> $products */
        $products = $query->limit($limit)->get();
        if ($configuredIds !== []) {
            $positions = array_flip($configuredIds);
            $products = $products->sortBy(fn (Product $product) => $positions[(string) $product->id] ?? PHP_INT_MAX)->values();
        }

        return response()->json(['data' => [
            'available' => true,
            'province' => $province,
            'city' => $city,
            'title' => (string) ($config['delivery.express3h.title'] ?? 'ارسال ۳ ساعته'),
            'subtitle' => (string) ($config['delivery.express3h.subtitle'] ?? 'کالاهای آماده ارسال سریع در شهر شما'),
            'products' => $products->map(fn (Product $product) => (new ProductCardResource($product))->resolve($request))->values()->all(),
        ]]);
    }

    private function normalize(string $value): string
    {
        $value = str_replace(['ي', 'ى', 'ك', "\u{200c}"], ['ی', 'ی', 'ک', ' '], trim($value));
        return preg_replace('/\s+/u', ' ', $value) ?: $value;
    }
}
