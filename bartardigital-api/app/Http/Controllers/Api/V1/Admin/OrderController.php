<?php

declare(strict_types=1);
namespace App\Http\Controllers\Api\V1\Admin;
use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
final class OrderController extends Controller { public function index(Request $r):JsonResponse{$q=Order::query()->withCount('items')->with('shippingMethod:id,name')->latest();if($r->filled('q')){$s=$r->string('q');$q->where(fn($x)=>$x->where('number','like',"%$s%")->orWhere('customer_name','like',"%$s%")->orWhere('mobile','like',"%$s%"));}if($r->filled('status'))$q->where('status',$r->string('status'));if($r->filled('payment_status'))$q->where('payment_status',$r->string('payment_status'));return response()->json($q->paginate(min(100,max(1,$r->integer('per_page',30)))));} public function show(Order $order):JsonResponse{return response()->json(['data'=>$order->load(['items.seller','shippingMethod','coupon','transactions','user'])]);} public function update(Request $r,Order $order):JsonResponse{$d=$r->validate(['status'=>['sometimes',Rule::in(['pending_payment','processing','shipped','completed','cancelled','refunded'])],'payment_status'=>['sometimes',Rule::in(['unpaid','pending','paid','failed','refunded'])],'tracking_code'=>['nullable','string','max:120'],'admin_note'=>['nullable','string','max:5000']]);if(($d['payment_status']??null)==='paid'&&!$order->paid_at)$d['paid_at']=now();if(($d['status']??null)==='shipped'&&!$order->shipped_at)$d['shipped_at']=now();if(($d['status']??null)==='completed'&&!$order->completed_at)$d['completed_at']=now();if(($d['status']??null)==='cancelled'&&!$order->cancelled_at)$d['cancelled_at']=now();$order->update($d);return response()->json(['data'=>$order->fresh(['items','shippingMethod','transactions'])]);} }
