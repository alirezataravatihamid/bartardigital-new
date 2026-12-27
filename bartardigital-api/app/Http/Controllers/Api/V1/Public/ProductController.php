<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductCardResource;
use App\Http\Resources\ProductResource;
use App\Queries\Catalog\ProductCatalogQuery;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class ProductController extends Controller
{
    public function __construct(private ProductCatalogQuery $query) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return ProductCardResource::collection($this->query->paginate($request->only(['category', 'brand', 'brands', 'q', 'per_page', 'featured', 'sale', 'sort', 'in_stock', 'min_price', 'max_price', 'rating', 'attributes', 'condition'])));
    }

    /** @return array<string, mixed> */
    public function facets(Request $request): array
    {
        return ['data' => $this->query->facets($request->only(['category', 'brand', 'brands', 'q']))];
    }

    public function show(string $slug): ProductResource
    {
        return new ProductResource($this->query->bySlug($slug));
    }
}
