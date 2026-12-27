<?php

declare(strict_types=1);

namespace App\Queries\Catalog;

use App\Models\Product;
use App\Models\SellerOffer;
use App\Services\Catalog\CatalogCache;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

final class ProductCatalogQuery
{
    public function __construct(private CatalogCache $cache) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = Product::query()->select([
            'id', 'category_id', 'brand_id', 'name', 'slug', 'thumbnail_path', 'badge_text', 'authenticity', 'status', 'is_featured',
            'sale_starts_at', 'sale_ends_at', 'sale_countdown_enabled', 'published_at',
        ])->published()->with([
            'brand:id,name,slug,logo_path',
            'category:id,name,slug,image_path',
            'variants' => fn ($q) => $q->where('is_active', true)->select(['id', 'product_id']),
            'variants.offers' => fn ($q) => $q->where('status', 'active')->select(['id', 'seller_id', 'variant_id', 'price', 'compare_at_price', 'status']),
            'variants.offers.inventories' => fn ($q) => $q->select(['id', 'offer_id', 'quantity', 'reserved_quantity']),
        ])->withCount(['reviews as approved_reviews_count' => fn ($q) => $q->where('status', 'approved')])
            ->withAvg(['reviews as approved_rating_average' => fn ($q) => $q->where('status', 'approved')], 'rating');

        $query->when($filters['category'] ?? null, fn (Builder $q, string $value) => $q->whereHas(
            'category', fn (Builder $x) => $x->where('slug', $value)->orWhere($x->getModel()->getQualifiedKeyName(), $value),
        ));
        $query->when($filters['brand'] ?? null, fn (Builder $q, string $value) => $q->whereHas(
            'brand', fn (Builder $x) => $x->where('slug', $value)->orWhere($x->getModel()->getQualifiedKeyName(), $value),
        ));
        $query->when($filters['brands'] ?? null, function (Builder $q, string $value): void {
            $brands = collect(explode(',', $value))->map(fn ($brand) => trim($brand))->filter()->unique()->values();
            if ($brands->isNotEmpty()) {
                $q->whereHas('brand', fn (Builder $brand) => $brand->whereIn('slug', $brands)->orWhereIn('id', $brands));
            }
        });
        $query->when($filters['featured'] ?? null, fn (Builder $q) => $q->where('is_featured', true));
        $query->when($filters['condition'] ?? null, fn (Builder $q, string $value) => $q->where('authenticity', $value));
        $query->when($filters['sale'] ?? null, function (Builder $q): void {
            $q->whereHas('variants.offers', fn (Builder $offer) => $offer
                ->where('status', 'active')
                ->whereNotNull('compare_at_price')->whereColumn('compare_at_price', '>', 'price'))
                ->where(fn (Builder $window) => $window->whereNull('sale_starts_at')->orWhere('sale_starts_at', '<=', now()))
                ->where(fn (Builder $window) => $window->whereNull('sale_ends_at')->orWhere('sale_ends_at', '>=', now()));
        });
        $query->when($filters['q'] ?? null, function (Builder $q, string $value): void {
            $q->where(fn (Builder $x) => $x
                ->where('name', 'like', "%{$value}%")
                ->orWhere('short_description', 'like', "%{$value}%")
                ->orWhere('sku', 'like', "%{$value}%")
                ->orWhereJsonContains('search_keywords', $value));
        });
        $query->when($filters['in_stock'] ?? null, fn (Builder $q) => $q->whereHas(
            'variants.offers.inventories', fn (Builder $inventory) => $inventory->whereRaw('(quantity - reserved_quantity) > 0'),
        ));
        $query->when($filters['min_price'] ?? null, fn (Builder $q, $value) => $q->whereHas(
            'variants.offers', fn (Builder $offer) => $offer->where('status', 'active')->where('price', '>=', (int) $value),
        ));
        $query->when($filters['max_price'] ?? null, fn (Builder $q, $value) => $q->whereHas(
            'variants.offers', fn (Builder $offer) => $offer->where('status', 'active')->where('price', '<=', (int) $value),
        ));
        $query->when($filters['rating'] ?? null, fn (Builder $q, $value) => $q->whereHas(
            'reviews', fn ($review) => $review->where('status', 'approved'), '>=', 1,
        )->withAvg(['reviews as approved_rating_average' => fn ($review) => $review->where('status', 'approved')], 'rating')
            ->having('approved_rating_average', '>=', (float) $value));

        $attributes = $filters['attributes'] ?? [];
        if (is_string($attributes)) {
            $decoded = json_decode($attributes, true);
            $attributes = is_array($decoded) ? $decoded : [];
        }
        foreach ((array) $attributes as $key => $value) {
            if ($key === '' || $value === '' || $value === null) {
                continue;
            }
            $values = collect(is_array($value) ? $value : [$value])->filter(fn ($item) => $item !== '' && $item !== null)->unique()->values();
            if ($values->isEmpty()) {
                continue;
            }
            $query->where(function (Builder $attributeQuery) use ($key, $values): void {
                foreach ($values as $index => $item) {
                    $candidate = [$key => $item];
                    if ($index === 0) {
                        $attributeQuery->whereJsonContains('attributes', $candidate);
                    } else {
                        $attributeQuery->orWhereJsonContains('attributes', $candidate);
                    }
                }
            });
        }

        match ($filters['sort'] ?? 'newest') {
            'oldest' => $query->oldest('published_at'),
            'name' => $query->orderBy('name'),
            'popular' => $query->orderByDesc('approved_reviews_count')->latest('published_at'),
            'rating' => $query->withAvg(['reviews as sort_rating' => fn ($r) => $r->where('status', 'approved')], 'rating')->orderByDesc('sort_rating'),
            'price_asc' => $this->orderByOfferPrice($query, 'asc'),
            'price_desc' => $this->orderByOfferPrice($query, 'desc'),
            'discount' => $query->whereHas('variants.offers', fn (Builder $offer) => $offer->where('status', 'active')->whereNotNull('compare_at_price')->whereColumn('compare_at_price', '>', 'price'))->latest('sale_starts_at'),
            'featured' => $query->orderByDesc('is_featured')->latest('published_at'),
            default => $query->latest('published_at'),
        };

        $perPage = min(48, max(1, (int) ($filters['per_page'] ?? 20)));
        $page = max(1, (int) request()->query('page', 1));
        $paginator = $this->cache->remember('products', ['filters' => $filters, 'page' => $page, 'per_page' => $perPage], fn () => $query->paginate($perPage, ['*'], 'page', $page));

        return $paginator->withQueryString();
    }

    /**
     * @return array{attributes: list<array{key:string,label:string,values:list<array{value:string,count:int}>}>}
     */
    public function facets(array $filters): array
    {
        $scope = collect($filters)->only(['category', 'brand', 'brands', 'q'])->filter(fn ($value) => $value !== null && $value !== '')->all();

        return $this->cache->remember('product-facets', $scope, function () use ($scope): array {
            $query = Product::query()->published()->select(['id', 'attributes']);
            $query->when($scope['category'] ?? null, fn (Builder $q, string $value) => $q->whereHas(
                'category', fn (Builder $x) => $x->where('slug', $value)->orWhere($x->getModel()->getQualifiedKeyName(), $value),
            ));
            $query->when($scope['brand'] ?? null, fn (Builder $q, string $value) => $q->whereHas(
                'brand', fn (Builder $x) => $x->where('slug', $value)->orWhere($x->getModel()->getQualifiedKeyName(), $value),
            ));
            $query->when($scope['brands'] ?? null, function (Builder $q, string $value): void {
                $brands = collect(explode(',', $value))->map(fn ($brand) => trim($brand))->filter()->unique()->values();
                if ($brands->isNotEmpty()) {
                    $q->whereHas('brand', fn (Builder $brand) => $brand->whereIn('slug', $brands)->orWhereIn('id', $brands));
                }
            });
            $query->when($scope['q'] ?? null, function (Builder $q, string $value): void {
                $q->where(fn (Builder $x) => $x
                    ->where('name', 'like', "%{$value}%")
                    ->orWhere('short_description', 'like', "%{$value}%")
                    ->orWhere('sku', 'like', "%{$value}%")
                    ->orWhereJsonContains('search_keywords', $value));
            });

            $counts = [];
            $query->orderByDesc('published_at')->limit(2000)->get()->each(function (Product $product) use (&$counts): void {
                foreach ((array) $product->attributes as $key => $rawValue) {
                    $label = trim((string) $key);
                    if ($label === '' || mb_strlen($label) > 80) {
                        continue;
                    }
                    $values = is_array($rawValue) ? $rawValue : [$rawValue];
                    foreach ($values as $raw) {
                        if (! is_scalar($raw)) {
                            continue;
                        }
                        $value = trim((string) $raw);
                        if ($value === '' || mb_strlen($value) > 120) {
                            continue;
                        }
                        $counts[$label][$value] = ($counts[$label][$value] ?? 0) + 1;
                    }
                }
            });

            $attributes = collect($counts)
                ->map(function (array $values, string $key): array {
                    arsort($values);

                    return [
                        'key' => $key,
                        'label' => $key,
                        'values' => collect($values)->take(24)->map(fn (int $count, string $value) => ['value' => $value, 'count' => $count])->values()->all(),
                        'weight' => array_sum($values),
                    ];
                })
                ->filter(fn (array $facet) => count($facet['values']) >= 1)
                ->sortByDesc('weight')
                ->take(10)
                ->map(fn (array $facet) => collect($facet)->except('weight')->all())
                ->values()
                ->all();

            return ['attributes' => $attributes];
        });
    }

    public function bySlug(string $slug): Product
    {
        return $this->cache->remember('product', ['slug' => $slug], fn () => Product::query()->published()->where('slug', $slug)->with([
            'brand', 'category', 'variants.offers.seller', 'variants.offers.inventories',
            'reviews', 'seo', 'warranties',
            'questions' => fn ($q) => $q->where('status', 'approved')->latest()->limit(10),
            'questions.answers' => fn ($q) => $q->where('status', 'approved')->oldest(),
            'priceHistory' => fn ($q) => $q->where('captured_at', '>=', now()->subMonths(6))->oldest('captured_at')->limit(180),
        ])->firstOrFail());
    }

    private function orderByOfferPrice(Builder $query, string $direction): Builder
    {
        return $query->orderBy(
            SellerOffer::query()
                ->select('price')
                ->join('product_variants', 'product_variants.id', '=', 'seller_offers.variant_id')
                ->whereColumn('product_variants.product_id', 'products.id')
                ->where('seller_offers.status', 'active')
                ->orderBy('price')->limit(1),
            $direction,
        );
    }
}
