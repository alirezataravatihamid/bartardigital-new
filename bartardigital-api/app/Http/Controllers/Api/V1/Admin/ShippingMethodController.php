<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ShippingMethod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

final class ShippingMethodController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data'=>ShippingMethod::query()->with(['shippingZones','deliverySlots.zone'])->orderBy('position')->get()]);
    }
    public function store(Request $request): JsonResponse
    {
        $data=$this->data($request); $zoneRules=$data['zone_rules']??[]; unset($data['zone_rules']);
        $method=DB::transaction(function()use($data,$zoneRules){$method=ShippingMethod::query()->create($data);$this->syncZones($method,$zoneRules);return $method;});
        return response()->json(['data'=>$method->fresh(['shippingZones','deliverySlots.zone'])],201);
    }
    public function update(Request $request,ShippingMethod $shippingMethod): JsonResponse
    {
        $data=$this->data($request,true,$shippingMethod); $hasZones=array_key_exists('zone_rules',$data); $zoneRules=$data['zone_rules']??[]; unset($data['zone_rules']);
        DB::transaction(function()use($shippingMethod,$data,$hasZones,$zoneRules){$shippingMethod->update($data);if($hasZones)$this->syncZones($shippingMethod,$zoneRules);});
        return response()->json(['data'=>$shippingMethod->fresh(['shippingZones','deliverySlots.zone'])]);
    }
    public function destroy(ShippingMethod $shippingMethod): JsonResponse {$shippingMethod->delete();return response()->json(['message'=>'روش ارسال حذف شد.']);}
    private function data(Request $request,bool $updating=false,?ShippingMethod $shippingMethod=null):array
    {
        return $request->validate([
            'name'=>[$updating?'sometimes':'required','string','max:140'],'code'=>[$updating?'sometimes':'required','string','max:80',Rule::unique('shipping_methods','code')->ignore($shippingMethod?->id)],'description'=>['nullable','string'],'cost'=>['sometimes','integer','min:0'],'free_above'=>['nullable','integer','min:0'],'estimated_days_min'=>['nullable','integer','min:0'],'estimated_days_max'=>['nullable','integer','min:0'],'is_active'=>['sometimes','boolean'],'position'=>['sometimes','integer','min:0'],
            'zone_rules'=>['sometimes','array'],'zone_rules.*.zone_id'=>['required_with:zone_rules','exists:shipping_zones,id','distinct'],'zone_rules.*.cost'=>['nullable','integer','min:0'],'zone_rules.*.free_above'=>['nullable','integer','min:0'],'zone_rules.*.estimated_days_min'=>['nullable','integer','min:0'],'zone_rules.*.estimated_days_max'=>['nullable','integer','min:0'],'zone_rules.*.same_day'=>['sometimes','boolean'],'zone_rules.*.cutoff_time'=>['nullable','date_format:H:i'],'zone_rules.*.is_active'=>['sometimes','boolean'],
        ]);
    }
    private function syncZones(ShippingMethod $method,array $rules):void
    {
        $sync=[]; foreach($rules as $row){$sync[$row['zone_id']]=['cost'=>$row['cost']??null,'free_above'=>$row['free_above']??null,'estimated_days_min'=>$row['estimated_days_min']??null,'estimated_days_max'=>$row['estimated_days_max']??null,'same_day'=>(bool)($row['same_day']??false),'cutoff_time'=>$row['cutoff_time']??null,'is_active'=>(bool)($row['is_active']??true)];}$method->shippingZones()->sync($sync);
    }
}
