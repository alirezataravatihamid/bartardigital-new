<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\SellerOffer;
use App\Models\Warranty;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class CartController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json($this->payload($this->cart($request)));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'offer_id' => ['required','exists:seller_offers,id'],
            'warranty_id' => ['nullable','exists:warranties,id'],
            'quantity' => ['required','integer','min:1','max:100'],
        ]);
        $cart = $this->cart($request);
        $offer = SellerOffer::query()->with(['variant.product.warranties','seller','inventories'])->where('status','active')->findOrFail($data['offer_id']);
        $available = $offer->inventories->sum(fn ($inventory) => $inventory->availableQuantity());
        abort_if($available < (int) $data['quantity'], 422, 'موجودی این کالا کافی نیست.');

        $warranty = $this->resolveWarranty($offer, $data['warranty_id'] ?? null);
        $warrantyPrice = $warranty ? $warranty->priceFor((int) $offer->price, $warranty->pivot) : 0;

        $item = CartItem::query()->firstOrNew(['cart_id'=>$cart->id,'offer_id'=>$offer->id]);
        $item->quantity = min(100, ($item->exists ? (int) $item->quantity : 0) + (int) $data['quantity']);
        abort_if($available < $item->quantity, 422, 'موجودی این کالا کافی نیست.');
        $item->unit_price = (int) $offer->price;
        $item->warranty_id = $warranty?->id;
        $item->warranty_price = $warrantyPrice;
        $item->save();
        return response()->json($this->payload($cart->fresh()), 201);
    }

    public function update(Request $request, CartItem $item): JsonResponse
    {
        $data = $request->validate([
            'quantity' => ['sometimes','integer','min:1','max:100'],
            'warranty_id' => ['sometimes','nullable','exists:warranties,id'],
        ]);
        $cart = $this->cart($request); abort_unless($item->cart_id === $cart->id, 404);
        $item->load(['offer.inventories','offer.variant.product.warranties']);
        $available = $item->offer->inventories->sum(fn ($inventory) => $inventory->availableQuantity());
        $quantity = (int) ($data['quantity'] ?? $item->quantity);
        abort_if($available < $quantity, 422, 'موجودی این کالا کافی نیست.');
        $warranty = array_key_exists('warranty_id', $data)
            ? $this->resolveWarranty($item->offer, $data['warranty_id'])
            : $item->warranty;
        $item->update([
            'quantity'=>$quantity,
            'unit_price'=>(int)$item->offer->price,
            'warranty_id'=>$warranty?->id,
            'warranty_price'=>$warranty ? $warranty->priceFor((int)$item->offer->price, $warranty->pivot) : 0,
        ]);
        return response()->json($this->payload($cart->fresh()));
    }

    public function destroy(Request $request, CartItem $item): JsonResponse
    {
        $cart = $this->cart($request); abort_unless($item->cart_id === $cart->id, 404); $item->delete();
        return response()->json($this->payload($cart->fresh()));
    }

    private function resolveWarranty(SellerOffer $offer, ?string $warrantyId): ?Warranty
    {
        if (! $warrantyId) return null;
        $warranty = $offer->variant->product->warranties->firstWhere('id', $warrantyId);
        if (! $warranty || ! $warranty->is_active) {
            throw ValidationException::withMessages(['warranty_id' => 'این گارانتی برای محصول انتخاب‌شده فعال نیست.']);
        }
        return $warranty;
    }

    private function cart(Request $request): Cart
    {
        $token = (string) ($request->header('X-Cart-Token') ?: $request->input('cart_token'));
        if ($request->user()) {
            $cart = Cart::query()->firstOrCreate(['user_id'=>$request->user()->id], ['currency'=>'IRR','expires_at'=>now()->addDays(30)]);
            if ($token !== '') {
                $guest = Cart::query()->where('session_key',$token)->whereNull('user_id')->whereKeyNot($cart->id)->first();
                $guest?->items()->get()->each(function ($item) use ($cart): void {
                    CartItem::query()->updateOrCreate(
                        ['cart_id'=>$cart->id,'offer_id'=>$item->offer_id],
                        ['quantity'=>$item->quantity,'unit_price'=>$item->unit_price,'warranty_id'=>$item->warranty_id,'warranty_price'=>$item->warranty_price],
                    );
                });
            }
            return $cart;
        }
        if ($token === '') $token = (string) Str::uuid();
        return Cart::query()->firstOrCreate(['session_key'=>$token], ['currency'=>'IRR','expires_at'=>now()->addDays(30)]);
    }

    private function payload(Cart $cart): array
    {
        $cart->load(['items.offer.variant.product.warranties','items.offer.seller','items.offer.inventories','items.warranty']);
        $items = $cart->items->map(function ($item): array {
            $offer = $item->offer; $product = $offer->variant->product;
            $lineBase = (int)$item->quantity * (int)$item->unit_price;
            $lineWarranty = (int)$item->quantity * (int)$item->warranty_price;
            return [
                'id'=>$item->id,'offer_id'=>$item->offer_id,'quantity'=>(int)$item->quantity,'unit_price'=>(int)$item->unit_price,
                'warranty_price'=>(int)$item->warranty_price,'line_total'=>$lineBase+$lineWarranty,
                'available_stock'=>$offer->inventories->sum(fn($inventory)=>$inventory->availableQuantity()),
                'product'=>['id'=>$product->id,'name'=>$product->name,'slug'=>$product->slug,'thumbnail_path'=>$product->thumbnail_path,'shipping_options'=>$product->shipping_options ?? []],
                'variant'=>['id'=>$offer->variant->id,'name'=>$offer->variant->name,'sku'=>$offer->variant->sku,'attributes'=>$offer->variant->attributes],
                'seller'=>['id'=>$offer->seller->id,'name'=>$offer->seller->name],
                'warranty'=>$item->warranty ? ['id'=>$item->warranty->id,'name'=>$item->warranty->name,'price'=>(int)$item->warranty_price] : null,
                'available_warranties'=>$product->warranties->where('is_active',true)->map(fn($warranty)=>[
                    'id'=>$warranty->id,'name'=>$warranty->name,'provider_name'=>$warranty->provider_name,'duration_months'=>$warranty->duration_months,
                    'price'=>$warranty->priceFor((int)$offer->price,$warranty->pivot),'is_default'=>(bool)$warranty->pivot->is_default,
                ])->values(),
            ];
        });
        return ['cart_token'=>$cart->session_key,'data'=>[
            'id'=>$cart->id,'currency'=>$cart->currency,'items'=>$items,'items_count'=>$items->sum('quantity'),
            'subtotal'=>$items->sum('line_total'),'products_subtotal'=>$items->sum(fn($item)=>$item['unit_price']*$item['quantity']),
            'warranty_total'=>$items->sum(fn($item)=>$item['warranty_price']*$item['quantity']),
        ]];
    }
}
