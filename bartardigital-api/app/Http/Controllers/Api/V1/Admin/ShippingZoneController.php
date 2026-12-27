<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ShippingZone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ShippingZoneController extends Controller
{
    public function index(): JsonResponse { return response()->json(['data' => ShippingZone::query()->with('methods')->orderBy('position')->get()]); }
    public function store(Request $request): JsonResponse { return response()->json(['data' => ShippingZone::query()->create($this->data($request))], 201); }
    public function update(Request $request, ShippingZone $shippingZone): JsonResponse { $shippingZone->update($this->data($request, true)); return response()->json(['data' => $shippingZone->fresh('methods')]); }
    public function destroy(ShippingZone $shippingZone): JsonResponse { $shippingZone->delete(); return response()->json(['message' => 'منطقه ارسال حذف شد.']); }
    private function data(Request $request, bool $updating = false): array { return $request->validate([
        'name' => [$updating ? 'sometimes' : 'required','string','max:160'], 'provinces'=>['nullable','array'], 'provinces.*'=>['string','max:100'], 'cities'=>['nullable','array'], 'cities.*'=>['string','max:100'], 'postal_prefixes'=>['nullable','array'], 'postal_prefixes.*'=>['string','max:20'], 'is_active'=>['sometimes','boolean'], 'position'=>['sometimes','integer','min:0'],
    ]); }
}
