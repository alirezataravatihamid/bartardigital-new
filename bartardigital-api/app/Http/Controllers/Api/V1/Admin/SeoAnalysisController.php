<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Seo\AnalyzeSeoRequest;
use App\Services\Seo\SeoAnalyzer;
use Illuminate\Http\JsonResponse;

final class SeoAnalysisController extends Controller
{
    public function __construct(private SeoAnalyzer $analyzer)
    {
    }

    public function __invoke(AnalyzeSeoRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->analyzer->analyze($request->validated('content'), $request->validated('seo'))]);
    }
}
