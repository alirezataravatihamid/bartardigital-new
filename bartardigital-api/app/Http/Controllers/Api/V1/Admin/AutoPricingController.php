<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AutoPricingRule;
use App\Services\Pricing\AutoPricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class AutoPricingController extends Controller
{
    public function __construct(private AutoPricingService $pricing) {}
    public function index(): JsonResponse { return response()->json(['data' => AutoPricingRule::query()->with('category:id,name,slug')->orderBy('name')->get()]); }
    public function store(Request $request): JsonResponse { return response()->json(['data' => AutoPricingRule::query()->create($this->validated($request))], Response::HTTP_CREATED); }
    public function update(Request $request, AutoPricingRule $autoPricingRule): JsonResponse { $autoPricingRule->update($this->validated($request, true)); return response()->json(['data' => $autoPricingRule->fresh('category:id,name,slug')]); }
    public function destroy(AutoPricingRule $autoPricingRule): Response { $autoPricingRule->delete(); return response()->noContent(); }
    public function run(Request $request, AutoPricingRule $autoPricingRule): JsonResponse
    {
        $data = $request->validate(['product_ids' => ['nullable', 'array', 'max:500'], 'product_ids.*' => ['string', 'exists:products,id']]);
        return response()->json(['data' => $this->pricing->runRule($autoPricingRule, $data['product_ids'] ?? null)]);
    }
    public function status(Request $request): JsonResponse
    {
        $data = $request->validate(['sites' => ['nullable', 'array'], 'sites.*' => ['string', 'max:80']]);
        return response()->json(['data' => $this->pricing->providerStatus($data['sites'] ?? [])]);
    }
    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';
        return $request->validate([
            'category_id' => ['nullable', 'string', 'exists:product_categories,id'], 'name' => [$required, 'string', 'max:160'],
            'category_key' => [$required, 'string', 'max:60'], 'buy_sources' => ['nullable', 'array'], 'buy_sources.*' => ['string', 'max:80'],
            'sell_sources' => ['nullable', 'array'], 'sell_sources.*' => ['string', 'max:80'], 'competition_percentage' => ['numeric', 'min:0', 'max:100'],
            'profit_multiplier' => ['numeric', 'min:0', 'max:1000'], 'profit_ranges' => ['nullable', 'array'], 'profit_ranges.*.min' => ['required_with:profit_ranges', 'integer', 'min:0'],
            'profit_ranges.*.max' => ['required_with:profit_ranges', 'integer', 'gt:profit_ranges.*.min'], 'profit_ranges.*.profit' => ['required_with:profit_ranges', 'numeric', 'min:0'],
            'profit_ranges.*.type' => ['required_with:profit_ranges', 'in:fixed,percent'], 'stock_quantity' => ['integer', 'min:0', 'max:100000000'],
            'interval_minutes' => ['integer', 'min:5', 'max:10080'], 'disable_when_unpriced' => ['boolean'], 'is_active' => ['boolean'],
        ]);
    }
}
