<?php

declare(strict_types=1);

namespace App\Queries\Catalog;

use App\Models\Brand;
use App\Models\ProductCategory;

final class CatalogOptionsQuery
{
    /**
     * @return array{categories: \Illuminate\Database\Eloquent\Collection, brands: \Illuminate\Database\Eloquent\Collection}
     */
    public function all(): array
    {
        return [
            'categories' => ProductCategory::query()
                ->where('is_active', true)
                ->orderBy('position')
                ->orderBy('name')
                ->get(['id', 'name', 'slug']),
            'brands' => Brand::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'slug']),
        ];
    }
}
