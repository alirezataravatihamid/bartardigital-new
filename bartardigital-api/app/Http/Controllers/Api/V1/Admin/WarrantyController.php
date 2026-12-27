<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Warranty;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class WarrantyController extends Controller
{
    public function index(): JsonResponse { return response()->json(['data' => Warranty::query()->orderBy('position')->orderBy('name')->get()]); }
    public function store(Request $request): JsonResponse { return response()->json(['data' => Warranty::query()->create($this->data($request))], 201); }
    public function update(Request $request, Warranty $warranty): JsonResponse { $warranty->update($this->data($request, true, $warranty)); return response()->json(['data' => $warranty->fresh()]); }
    public function destroy(Warranty $warranty): JsonResponse { $warranty->delete(); return response()->json(['message' => 'گارانتی حذف شد.']); }
    private function data(Request $request, bool $updating = false, ?Warranty $warranty = null): array
    {
        return $request->validate([
            'name' => [$updating ? 'sometimes' : 'required','string','max:180'],
            'code' => [$updating ? 'sometimes' : 'required','string','max:80',Rule::unique('warranties','code')->ignore($warranty?->id)],
            'provider_name' => ['nullable','string','max:180'],
            'description' => ['nullable','string','max:5000'],
            'duration_months' => ['nullable','integer','min:0','max:240'],
            'pricing_type' => ['sometimes',Rule::in(['fixed','percent'])],
            'amount' => [$updating ? 'sometimes' : 'required','integer','min:0'],
            'min_amount' => ['nullable','integer','min:0'],
            'max_amount' => ['nullable','integer','min:0'],
            'is_active' => ['sometimes','boolean'],
            'position' => ['sometimes','integer','min:0'],
        ]);
    }
}
