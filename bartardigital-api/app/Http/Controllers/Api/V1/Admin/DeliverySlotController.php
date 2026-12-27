<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\DeliverySlot;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DeliverySlotController extends Controller
{
    public function index(): JsonResponse { return response()->json(['data' => DeliverySlot::query()->with(['shippingMethod','zone'])->orderBy('position')->get()]); }
    public function store(Request $request): JsonResponse { return response()->json(['data'=>DeliverySlot::query()->create($this->data($request))],201); }
    public function update(Request $request, DeliverySlot $deliverySlot): JsonResponse { $deliverySlot->update($this->data($request,true)); return response()->json(['data'=>$deliverySlot->fresh(['shippingMethod','zone'])]); }
    public function destroy(DeliverySlot $deliverySlot): JsonResponse { $deliverySlot->delete(); return response()->json(['message'=>'بازه تحویل حذف شد.']); }
    private function data(Request $request,bool $updating=false):array { return $request->validate([
        'shipping_method_id'=>[$updating?'sometimes':'required','exists:shipping_methods,id'],'shipping_zone_id'=>['nullable','exists:shipping_zones,id'],'label'=>[$updating?'sometimes':'required','string','max:160'],'weekdays'=>['nullable','array'],'weekdays.*'=>['integer','between:0,6'],'starts_at'=>[$updating?'sometimes':'required','date_format:H:i'],'ends_at'=>[$updating?'sometimes':'required','date_format:H:i'],'capacity'=>['nullable','integer','min:1'],'extra_cost'=>['sometimes','integer','min:0'],'lead_time_minutes'=>['sometimes','integer','min:0'],'is_active'=>['sometimes','boolean'],'position'=>['sometimes','integer','min:0'],
    ]); }
}
