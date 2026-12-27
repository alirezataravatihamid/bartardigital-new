<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\DeliverySlot;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\User;
use App\Services\PromotionEngine;
use App\Services\WalletService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class CheckoutController extends Controller
{
    public function __construct(private WalletService $wallets, private PromotionEngine $promotions) {}

    public function options(Request $request): JsonResponse
    {
        $province = trim((string)$request->query('province',''));
        $city = trim((string)$request->query('city',''));
        $postal = trim((string)$request->query('postal_code',''));
        $zone = $this->matchingZone($province ?: null, $city ?: null, $postal ?: null);
        $cart = $this->findCart($request);
        $allowedMethodIds = $cart ? $this->allowedShippingMethodIds($cart) : [];
        $handlingDays = $cart ? $this->maxHandlingDays($cart) : 0;
        $methods = ShippingMethod::query()->where('is_active',true)->with(['shippingZones','deliverySlots'])->orderBy('position')->get()
            ->filter(fn($method) => ($allowedMethodIds === [] || in_array($method->id, $allowedMethodIds, true)) && ($method->shippingZones->isEmpty() || ($zone && $method->shippingZones->contains('id',$zone->id))))
            ->map(function ($method) use ($zone, $handlingDays): array {
                $pivotZone = $zone ? $method->shippingZones->firstWhere('id',$zone->id) : null;
                $earliestDays = $this->earliestDeliveryDays($method, $pivotZone, $handlingDays);
                return [
                    'id'=>$method->id,'name'=>$method->name,'code'=>$method->code,'description'=>$method->description,
                    'cost'=>(int)($pivotZone?->pivot?->cost ?? $method->cost),
                    'free_above'=>$pivotZone?->pivot?->free_above ?? $method->free_above,
                    'estimated_days_min'=>$pivotZone?->pivot?->estimated_days_min ?? $method->estimated_days_min,
                    'estimated_days_max'=>$pivotZone?->pivot?->estimated_days_max ?? $method->estimated_days_max,
                    'same_day'=>(bool)($pivotZone?->pivot?->same_day ?? false),
                    'cutoff_time'=>$pivotZone?->pivot?->cutoff_time,
                    'earliest_delivery_date'=>CarbonImmutable::today()->addDays($earliestDays)->toDateString(),
                    'delivery_options'=>$this->deliveryOptions($method, $zone, $earliestDays),
                ];
            })->values();
        $wallet = $request->user() ? $this->wallets->account($request->user()) : null;
        return response()->json([
            'shipping_zone'=>$zone ? ['id'=>$zone->id,'name'=>$zone->name] : null,
            'shipping_methods'=>$methods,
            'payment_methods'=>[['code'=>'manual','name'=>'ثبت سفارش و پرداخت هماهنگ‌شده'],['code'=>'cod','name'=>'پرداخت در محل']],
            'wallet'=>$wallet ? ['balance'=>(int)$wallet->balance,'status'=>$wallet->status] : null,
            'cart_handling_days'=>$handlingDays,
        ]);
    }

    public function promotionPreview(Request $request): JsonResponse
    {
        $data = $request->validate([
            'coupon_code' => ['nullable', 'string', 'max:80'],
        ]);
        $cart = $this->findCart($request);
        abort_unless($cart, 404, 'سبد خرید پیدا نشد.');
        $cart->loadMissing(['items.offer.variant.product.category', 'items.offer.variant.product.brand', 'items.offer.seller', 'items.warranty']);
        abort_if($cart->items->isEmpty(), 422, 'سبد خرید خالی است.');
        $subtotal = (int) $cart->items->sum(fn ($item) => ((int) $item->offer->price + (int) $item->warranty_price) * (int) $item->quantity);
        $coupon = null;
        if (! empty($data['coupon_code'])) {
            $coupon = Coupon::query()->whereRaw('LOWER(code)=?', [mb_strtolower(trim($data['coupon_code']))])->first();
            if (! $coupon) throw ValidationException::withMessages(['coupon_code' => 'کد تخفیف معتبر نیست.']);
        }
        $resolved = $this->promotions->resolve($cart, $request->user(), $coupon, $subtotal);
        if (! $resolved['ok']) throw ValidationException::withMessages(['coupon_code' => $resolved['error']]);
        return response()->json([
            'subtotal' => $subtotal,
            'discount_total' => $resolved['discount_total'],
            'payable_before_shipping' => max(0, $subtotal - $resolved['discount_total']),
            'applied' => $resolved['breakdown'],
            'suggestions' => $this->promotions->storefrontSuggestions($cart, $request->user(), $subtotal),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'cart_token'=>['required_without:user_id','nullable','string'],'customer_name'=>['required','string','max:150'],'email'=>['nullable','email','max:255'],'mobile'=>['required','string','max:30'],
            'shipping_address'=>['required','array'],'shipping_address.province'=>['required','string','max:100'],'shipping_address.city'=>['required','string','max:100'],'shipping_address.address'=>['required','string','max:1000'],'shipping_address.postal_code'=>['nullable','string','max:20'],
            'billing_address'=>['nullable','array'],'shipping_method_id'=>['required','exists:shipping_methods,id'],'delivery_slot_id'=>['nullable','exists:delivery_slots,id'],'delivery_date'=>['nullable','date','after_or_equal:today'],
            'coupon_code'=>['nullable','string','max:80'],'payment_method'=>['required','in:manual,cod'],'use_wallet'=>['sometimes','boolean'],'wallet_amount'=>['nullable','integer','min:0'],'customer_note'=>['nullable','string','max:2000'],
        ]);
        $cart = Cart::query()->when($request->user(),fn($q)=>$q->where('user_id',$request->user()->id),fn($q)=>$q->where('session_key',$data['cart_token']??''))
            ->with(['items.offer.variant.product.category','items.offer.variant.product.warranties','items.offer.seller','items.offer.inventories','items.warranty'])->firstOrFail();
        abort_if($cart->items->isEmpty(),422,'سبد خرید خالی است.');
        $allowedMethodIds = $this->allowedShippingMethodIds($cart);
        if ($allowedMethodIds !== [] && ! in_array($data['shipping_method_id'], $allowedMethodIds, true)) {
            throw ValidationException::withMessages(['shipping_method_id'=>'این روش ارسال برای یکی از کالاهای سبد مجاز نیست.']);
        }
        $handlingDays = $this->maxHandlingDays($cart);

        $zone = $this->matchingZone($data['shipping_address']['province'],$data['shipping_address']['city'],$data['shipping_address']['postal_code']??null);
        $shipping = ShippingMethod::query()->where('is_active',true)->with('shippingZones')->findOrFail($data['shipping_method_id']);
        if ($shipping->shippingZones->isNotEmpty() && (! $zone || ! $shipping->shippingZones->contains('id',$zone->id))) {
            throw ValidationException::withMessages(['shipping_method_id'=>'این روش ارسال برای شهر انتخاب‌شده فعال نیست.']);
        }
        $slot = !empty($data['delivery_slot_id']) ? DeliverySlot::query()->where('is_active',true)->findOrFail($data['delivery_slot_id']) : null;
        if ($slot && ($slot->shipping_method_id !== $shipping->id || ($slot->shipping_zone_id && $slot->shipping_zone_id !== $zone?->id))) {
            throw ValidationException::withMessages(['delivery_slot_id'=>'بازه تحویل انتخاب‌شده با روش یا شهر ارسال مطابقت ندارد.']);
        }
        $deliveryDate = !empty($data['delivery_date']) ? CarbonImmutable::parse($data['delivery_date'])->startOfDay() : null;
        $pivotZone = $zone ? $shipping->shippingZones->firstWhere('id',$zone->id) : null;
        $earliestDays = $this->earliestDeliveryDays($shipping, $pivotZone, $handlingDays);
        if ($deliveryDate && $deliveryDate->lt(CarbonImmutable::today()->addDays($earliestDays))) {
            throw ValidationException::withMessages(['delivery_date'=>'این سفارش برای تاریخ انتخاب‌شده آماده تحویل نیست.']);
        }
        if ($slot && $deliveryDate && ! $this->slotAvailableOn($slot,$deliveryDate)) {
            throw ValidationException::withMessages(['delivery_date'=>'این بازه تحویل برای تاریخ انتخاب‌شده فعال نیست.']);
        }

        $order = DB::transaction(function () use ($data,$cart,$request,$shipping,$zone,$slot,$deliveryDate): Order {
            if ($slot) {
                $slot = DeliverySlot::query()->whereKey($slot->id)->lockForUpdate()->firstOrFail();
                if ($deliveryDate && ! $this->slotAvailableOn($slot, $deliveryDate)) {
                    throw ValidationException::withMessages(['delivery_date'=>'ظرفیت این بازه تحویل تکمیل شده یا دیگر در دسترس نیست.']);
                }
            }
            $subtotal=0;
            $lockedInventories=[];
            foreach($cart->items as $item){
                $inventories=Inventory::query()->where('offer_id',$item->offer_id)->lockForUpdate()->get();
                $available=$inventories->sum(fn($inventory)=>$inventory->availableQuantity());
                abort_if($available<$item->quantity,422,'موجودی یکی از کالاها کافی نیست.');
                $lockedInventories[$item->id]=$inventories;
                $subtotal += ((int)$item->offer->price + (int)$item->warranty_price) * (int)$item->quantity;
            }
            $coupon = null;
            if (! empty($data['coupon_code'])) {
                $coupon = Coupon::query()->whereRaw('LOWER(code)=?', [mb_strtolower(trim($data['coupon_code']))])->lockForUpdate()->first();
                if (! $coupon) throw ValidationException::withMessages(['coupon_code' => 'کد تخفیف معتبر نیست.']);
            }
            $promotion = $this->promotions->resolve($cart, $request->user(), $coupon, $subtotal);
            if (! $promotion['ok']) throw ValidationException::withMessages(['coupon_code' => $promotion['error']]);
            $discount = (int) $promotion['discount_total'];
            $primaryCoupon = $coupon ?: ($promotion['applied']->first()['coupon'] ?? null);
            $pivotZone = $zone ? $shipping->shippingZones->firstWhere('id',$zone->id) : null;
            $baseShippingCost = (int)($pivotZone?->pivot?->cost ?? $shipping->cost);
            $freeAbove = $pivotZone?->pivot?->free_above ?? $shipping->free_above;
            $allFreeShipping = $cart->items->every(fn($item) => (bool) data_get($item->offer->variant->product->shipping_options ?? [], 'free_shipping', false));
            $shippingTotal = $allFreeShipping || ($freeAbove!==null && ($subtotal-$discount)>=(int)$freeAbove) ? 0 : $baseShippingCost;
            if ($slot) $shippingTotal += (int)$slot->extra_cost;
            $beforeWallet = max(0,$subtotal-$discount+$shippingTotal);
            $walletTotal=0;
            if (($data['use_wallet']??false) && $request->user()) {
                $account=$this->wallets->account($request->user());
                $requested=isset($data['wallet_amount'])?(int)$data['wallet_amount']:(int)$account->balance;
                $walletTotal=max(0,min($beforeWallet,$requested,(int)$account->balance));
            }
            $grandTotal=max(0,$beforeWallet-$walletTotal);
            $order=Order::query()->create([
                'number'=>$this->nextOrderNumber(),'user_id'=>$request->user()?->id,
                'customer_name'=>$data['customer_name'],'email'=>$data['email']??null,'mobile'=>$data['mobile'],'coupon_id'=>$primaryCoupon?->id,'shipping_method_id'=>$shipping->id,
                'delivery_slot_id'=>$slot?->id,'delivery_date'=>$deliveryDate?->toDateString(),'delivery_window_label'=>$slot?->label,'status'=>'processing','currency'=>'IRR','subtotal'=>$subtotal,'discount_total'=>$discount,'discount_breakdown'=>$promotion['breakdown'],'shipping_total'=>$shippingTotal,'wallet_total'=>$walletTotal,'grand_total'=>$grandTotal,
                'shipping_address'=>$data['shipping_address'],'billing_address'=>$data['billing_address']??$data['shipping_address'],'payment_method'=>$data['payment_method'],'payment_status'=>$grandTotal===0?'paid':'unpaid','customer_note'=>$data['customer_note']??null,'paid_at'=>$grandTotal===0?now():null,
            ]);
            foreach($cart->items as $item){
                $offer=$item->offer; $warranty=$item->warranty;
                $order->items()->create(['offer_id'=>$offer->id,'warranty_id'=>$warranty?->id,'warranty_name'=>$warranty?->name,'warranty_price'=>(int)$item->warranty_price,'seller_id'=>$offer->seller_id,'product_name'=>$offer->variant->product->name,'variant_name'=>$offer->variant->name,'sku'=>$offer->variant->sku,'quantity'=>$item->quantity,'unit_price'=>$offer->price,'cost_unit_price'=>$offer->variant->product->buy_price !== null ? (int) $offer->variant->product->buy_price : null,'line_total'=>((int)$offer->price+(int)$item->warranty_price)*(int)$item->quantity,'snapshot'=>['product_slug'=>$offer->variant->product->slug,'attributes'=>$offer->variant->attributes,'warranty'=>$warranty?->name,'seller_name'=>$offer->seller->name]]);
                $remaining=(int)$item->quantity; foreach($lockedInventories[$item->id] as $inventory){if($remaining<=0)break;$take=min($remaining,$inventory->availableQuantity());if($take>0){$inventory->decrement('quantity',$take);$remaining-=$take;}}
            }
            foreach ($promotion['applied'] as $appliedPromotion) {
                $appliedCoupon = $appliedPromotion['coupon'];
                CouponUsage::query()->create([
                    'coupon_id' => $appliedCoupon->id,
                    'order_id' => $order->id,
                    'user_id' => $request->user()?->id,
                    'discount_amount' => (int) $appliedPromotion['discount'],
                ]);
                $appliedCoupon->increment('used_count');
            }
            if($walletTotal>0 && $request->user()) $this->wallets->debit($request->user(),$walletTotal,'purchase','پرداخت سفارش '.$order->number,$order,$order->number);
            PaymentTransaction::query()->create(['order_id'=>$order->id,'gateway'=>$grandTotal===0?'wallet':$data['payment_method'],'status'=>$grandTotal===0?'paid':'pending','amount'=>$grandTotal,'verified_at'=>$grandTotal===0?now():null]);
            $cart->items()->delete(); return $order;
        });
        return response()->json(['message'=>'سفارش با موفقیت ثبت شد.','data'=>$order->load(['items.warranty','shippingMethod','deliverySlot','transactions'])],201);
    }

    private function findCart(Request $request): ?Cart
    {
        return Cart::query()
            ->when($request->user(), fn($q) => $q->where('user_id', $request->user()->id), fn($q) => $q->where('session_key', (string)$request->header('X-Cart-Token')))
            ->with(['items.offer.variant.product'])
            ->first();
    }

    private function allowedShippingMethodIds(Cart $cart): array
    {
        $sets = $cart->items->map(fn($item) => array_values(array_filter((array) data_get($item->offer->variant->product->shipping_options ?? [], 'allowed_method_ids', []))))->filter(fn($ids) => $ids !== [])->values();
        if ($sets->isEmpty()) return [];
        $allowed = $sets->first();
        foreach ($sets->slice(1) as $ids) $allowed = array_values(array_intersect($allowed, $ids));
        return array_values(array_unique($allowed));
    }

    private function maxHandlingDays(Cart $cart): int
    {
        return (int) $cart->items->max(fn($item) => (int) data_get($item->offer->variant->product->shipping_options ?? [], 'handling_time', 0));
    }

    private function matchingZone(?string $province, ?string $city, ?string $postal): ?ShippingZone
    {
        return ShippingZone::query()->where('is_active',true)->orderBy('position')->get()->first(fn($zone)=>$zone->matches($province,$city,$postal));
    }

    private function deliveryOptions(ShippingMethod $method, ?ShippingZone $zone, int $earliestDays = 0): array
    {
        $slots=$method->deliverySlots->filter(fn($slot)=>$slot->is_active && (!$slot->shipping_zone_id || $slot->shipping_zone_id===$zone?->id));
        $result=[];
        for($day=0;$day<7;$day++){
            $date=CarbonImmutable::today()->addDays($day + $earliestDays);
            foreach($slots as $slot){
                if(!$this->slotAvailableOn($slot,$date))continue;
                $result[]=['slot_id'=>$slot->id,'date'=>$date->toDateString(),'label'=>$slot->label,'starts_at'=>substr((string)$slot->starts_at,0,5),'ends_at'=>substr((string)$slot->ends_at,0,5),'extra_cost'=>(int)$slot->extra_cost];
            }
        }
        return $result;
    }

    private function earliestDeliveryDays(ShippingMethod $method, mixed $pivotZone, int $handlingDays): int
    {
        $transitDays = (int) ($pivotZone?->pivot?->estimated_days_min ?? $method->estimated_days_min ?? 0);
        $days = max(0, $handlingDays) + max(0, $transitDays);
        $sameDay = (bool) ($pivotZone?->pivot?->same_day ?? false);
        $cutoff = $pivotZone?->pivot?->cutoff_time;
        if ($sameDay && $cutoff && now()->format('H:i:s') > substr((string) $cutoff, 0, 8)) {
            $days = max(1, $days);
        }
        return $days;
    }

    private function slotAvailableOn(DeliverySlot $slot, CarbonImmutable $date): bool
    {
        $weekdays=array_map('intval',$slot->weekdays??[]); $day=$date->dayOfWeek; if($weekdays!==[]&&!in_array($day,$weekdays,true))return false;
        if($date->isToday() && $slot->lead_time_minutes>0){$start=CarbonImmutable::parse($date->toDateString().' '.$slot->starts_at);if(now()->addMinutes((int)$slot->lead_time_minutes)->greaterThan($start))return false;}
        if($slot->capacity){$count=Order::query()->where('delivery_slot_id',$slot->id)->whereDate('delivery_date',$date->toDateString())->whereNotIn('status',['cancelled','failed'])->count();if($count>=(int)$slot->capacity)return false;}
        return true;
    }

    private function nextOrderNumber(): string
    {
        do {
            $number = 'BD-'.now()->format('ymd-His').'-'.random_int(100, 999);
        } while (Order::query()->where('number', $number)->exists());

        return $number;
    }

}
