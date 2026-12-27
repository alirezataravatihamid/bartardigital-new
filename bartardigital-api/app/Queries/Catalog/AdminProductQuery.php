<?php

declare(strict_types=1);

namespace App\Queries\Catalog;

use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

final class AdminProductQuery
{
    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->base($filters)
            ->orderBy(match ($filters['sort'] ?? 'updated') {
                'name' => 'products.name', 'sku' => 'products.sku', default => 'products.updated_at'
            }, in_array($filters['sort'] ?? '', ['name', 'sku'], true) ? 'asc' : 'desc')
            ->orderBy('products.id')
            ->paginate(min(100, max(1, (int) ($filters['per_page'] ?? 25))))
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function export(array $filters): Builder
    {
        return $this->base($filters)->orderBy('products.id');
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function base(array $filters): Builder
    {
        $query = Product::query();
        if (($filters['trash'] ?? null) === 'only') {
            $query->onlyTrashed();
        } elseif (($filters['trash'] ?? null) === 'with') {
            $query->withTrashed();
        }

        if (($filters['pricing'] ?? '') === 'auto') {
            $query->where('auto_pricing_enabled', true);
        }
        if (($filters['pricing'] ?? '') === 'manual') {
            $query->where('auto_pricing_enabled', false);
        }
        if (($filters['pricing'] ?? '') === 'missing_reference') {
            $query->where(fn ($q) => $q->whereNull('pricing_reference')->orWhere('pricing_reference', ''));
        }
        $available = fn ($q) => $q->whereColumn('quantity', '>', 'reserved_quantity');
        if (($filters['stock'] ?? '') === 'in_stock') {
            $query->whereHas('variants.offers.inventories', $available);
        }
        if (($filters['stock'] ?? '') === 'out_of_stock') {
            $query->whereDoesntHave('variants.offers.inventories', $available);
        }
        if (($filters['stock'] ?? '') === 'low_stock') {
            $query->whereHas('variants.offers.inventories', fn ($q) => $q->whereRaw('quantity - reserved_quantity <= low_stock_threshold'));
        }

        return $query
            ->select('products.*')
            ->with(['brand', 'category', 'variants.offers.seller', 'variants.offers.inventories'])
            ->when($filters['ids'] ?? null, function (Builder $query, string $ids): void {
                $values = array_values(array_filter(array_map('trim', explode(',', $ids))));
                if ($values !== []) {
                    $query->whereIn('products.id', $values);
                }
            })
            ->when($filters['status'] ?? null, fn (Builder $query, string $status) => $query->where('products.status', $status))
            ->when($filters['category'] ?? null, fn (Builder $query, string $category) => $query->whereHas(
                'category',
                fn (Builder $categoryQuery) => $categoryQuery->where('slug', $category)->orWhere($categoryQuery->getModel()->getQualifiedKeyName(), $category),
            ))
            ->when($filters['brand'] ?? null, fn (Builder $query, string $brand) => $query->whereHas(
                'brand',
                fn (Builder $brandQuery) => $brandQuery->where('slug', $brand)->orWhere($brandQuery->getModel()->getQualifiedKeyName(), $brand),
            ))
            ->when($filters['q'] ?? null, fn (Builder $query, string $search) => $query->where(function (Builder $searchQuery) use ($search): void {
                $searchQuery
                    ->where('products.name', 'like', "%{$search}%")
                    ->orWhere('products.sku', 'like', "%{$search}%");
            }));
    }
}
