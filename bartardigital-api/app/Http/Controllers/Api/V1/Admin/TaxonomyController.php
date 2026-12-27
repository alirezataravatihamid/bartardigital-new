<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpsertTaxonomyTermRequest;
use App\Models\CmsTaxonomy;
use App\Models\CmsTermTaxonomy;
use App\Queries\Cms\TaxonomyQuery;
use App\Services\Cms\TaxonomyService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class TaxonomyController extends Controller
{
    public function __construct(
        private TaxonomyQuery $query,
        private TaxonomyService $service,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->query->all(),
        ]);
    }

    public function storeTerm(
        UpsertTaxonomyTermRequest $request,
        CmsTaxonomy $taxonomy,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->createTerm(
                $taxonomy,
                $request->validated(),
            ),
        ], Response::HTTP_CREATED);
    }

    public function updateTerm(
        UpsertTaxonomyTermRequest $request,
        CmsTermTaxonomy $termTaxonomy,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->updateTerm(
                $termTaxonomy,
                $request->validated(),
            ),
        ]);
    }

    public function destroyTerm(CmsTermTaxonomy $termTaxonomy): Response
    {
        $this->service->deleteTerm($termTaxonomy);

        return response()->noContent();
    }
}
