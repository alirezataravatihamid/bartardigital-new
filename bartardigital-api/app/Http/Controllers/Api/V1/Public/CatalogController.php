<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\ProductCategory;
use Illuminate\Http\JsonResponse;

final class CatalogController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json([
            'data' => ProductCategory::query()
                ->where('is_active', true)
                ->with('seo')
                ->withCount(['products' => fn ($query) => $query->published()])
                ->orderBy('position')
                ->get(),
        ]);
    }

    public function category(string $slug): JsonResponse
    {
        $category = ProductCategory::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->with(['seo', 'parent:id,name,slug'])
            ->withCount(['products' => fn ($query) => $query->published()])
            ->firstOrFail();

        return response()->json(['data' => $category]);
    }

    public function brands(): JsonResponse
    {
        return response()->json([
            'data' => Brand::query()
                ->where('is_active', true)
                ->with('seo')
                ->withCount(['products' => fn ($query) => $query->published()])
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function brand(string $slug): JsonResponse
    {
        $brand = Brand::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->with('seo')
            ->withCount(['products' => fn ($query) => $query->published()])
            ->firstOrFail();

        return response()->json(['data' => $brand]);
    }
}
