<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Queries\Cms\TaxonomyQuery;
use Illuminate\Http\JsonResponse;

final class TaxonomyController extends Controller
{
    public function __construct(private TaxonomyQuery $query)
    {
    }

    public function show(string $taxonomy): JsonResponse
    {
        return response()->json(['data' => $this->query->publicTerms($taxonomy)->map(fn ($x) => ['id' => $x->id, 'taxonomy' => $x->taxonomy->key,
            'name' => $x->term->name, 'slug' => $x->term->slug, 'description' => $x->term->description, 'count' => $x->content_count,
            'parent_id' => $x->parent_id])]);
    }
}
