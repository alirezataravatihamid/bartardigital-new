<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\SellerOffer;
use App\Models\SellerProductRequest;
use App\Models\Warehouse;
use App\Services\SlugService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

final class SellerProductRequestController extends Controller
{
    public function __construct(private SlugService $slugs) {}

    public function index(Request $request): JsonResponse
    {
        $query = SellerProductRequest::query()->with(['seller:id,name,logo_path,satisfaction_rate,rating_average,rating_count', 'category:id,name', 'brand:id,name', 'approvedProduct:id,name,slug'])->latest();
        if ($request->filled('status')) $query->where('status', $request->string('status'));
        if ($request->filled('q')) {
            $term = trim((string) $request->string('q'));
            $query->where(fn ($builder) => $builder->where('name', 'like', "%{$term}%")->orWhereHas('seller', fn ($seller) => $seller->where('name', 'like', "%{$term}%")));
        }
        return response()->json($query->paginate(30));
    }

    public function review(Request $request, SellerProductRequest $sellerProductRequest): JsonResponse
    {
        $data = $request->validate([
            'action' => ['required', Rule::in(['approve','reject'])],
            'admin_note' => ['nullable','string','max:2000'],
        ]);
        if ($data['action'] === 'reject') {
            $sellerProductRequest->update(['status'=>'rejected','admin_note'=>$data['admin_note'] ?? null,'reviewed_at'=>now()]);
            return response()->json(['message'=>'درخواست کالا رد شد.','data'=>$sellerProductRequest->fresh()->load(['seller','category','brand'])]);
        }
        if ($sellerProductRequest->status === 'approved' && $sellerProductRequest->approved_product_id) {
            return response()->json(['message'=>'این درخواست قبلا بررسی شده است.','data'=>$sellerProductRequest->fresh()->load('approvedProduct')]);
        }

        $product = DB::transaction(function () use ($sellerProductRequest, $data): Product {
            $base = $this->slugs->normalize($sellerProductRequest->name);
            $slug = $base ?: 'seller-product';
            $candidate = $slug; $index = 2;
            while (Product::query()->where('slug', $candidate)->exists()) $candidate = $slug.'-'.$index++;
            $productSku = $sellerProductRequest->sku;
            if ($productSku && Product::query()->where('sku', $productSku)->exists()) $productSku .= '-'.strtoupper(substr($sellerProductRequest->id, -5));
            $variants = collect($sellerProductRequest->variants ?: []);
            $product = Product::query()->create([
                'category_id'=>$sellerProductRequest->category_id,
                'brand_id'=>$sellerProductRequest->brand_id,
                'name'=>$sellerProductRequest->name,
                'slug'=>$candidate,
                'sku'=>$productSku,
                'product_type'=>$variants->count() > 1 ? 'variable' : 'simple',
                'short_description'=>$sellerProductRequest->short_description,
                'description'=>$sellerProductRequest->description,
                'thumbnail_path'=>$sellerProductRequest->thumbnail_path,
                'gallery'=>$sellerProductRequest->gallery ?: [],
                'attributes'=>$sellerProductRequest->attributes ?: [],
                'status'=>'published','published_at'=>now(),'allow_reviews'=>true,'is_featured'=>false,
                'authenticity'=>'original','return_policy'=>'۷ روز ضمانت بازگشت طبق شرایط فروشگاه',
            ]);
            $warehouse = Warehouse::query()->firstOrCreate(['seller_id'=>$sellerProductRequest->seller_id,'code'=>'seller-'.$sellerProductRequest->seller_id], ['name'=>'انبار اصلی '.$sellerProductRequest->seller->name,'is_active'=>true]);
            foreach ($variants as $position => $row) {
                $sku = (string) ($row['sku'] ?? 'SELLER-'.substr($sellerProductRequest->id,-6).'-'.($position+1));
                $candidateSku = $sku; $suffix = 2;
                while (ProductVariant::query()->where('sku', $candidateSku)->exists()) $candidateSku = $sku.'-'.$suffix++;
                $variant = ProductVariant::query()->create([
                    'product_id'=>$product->id,'sku'=>$candidateSku,'name'=>$row['name'] ?? 'نسخه اصلی',
                    'attributes'=>$row['attributes'] ?? [],'image_path'=>$row['image_path'] ?? null,'weight_grams'=>$row['weight_grams'] ?? null,'is_active'=>true,
                ]);
                $offer = SellerOffer::query()->create([
                    'seller_id'=>$sellerProductRequest->seller_id,'variant_id'=>$variant->id,'seller_sku'=>$sku,
                    'price'=>(int) ($row['price'] ?? 0),'compare_at_price'=>isset($row['compare_at_price']) ? (int) $row['compare_at_price'] : null,
                    'lead_time_days'=>(int) ($row['lead_time_days'] ?? 0),'status'=>((int) ($row['stock'] ?? 0)) > 0 ? 'active' : 'out_of_stock',
                ]);
                Inventory::query()->create(['offer_id'=>$offer->id,'warehouse_id'=>$warehouse->id,'quantity'=>(int) ($row['stock'] ?? 0),'reserved_quantity'=>0,'low_stock_threshold'=>2]);
            }
            $sellerProductRequest->update(['status'=>'approved','admin_note'=>$data['admin_note'] ?? null,'approved_product_id'=>$product->id,'reviewed_at'=>now()]);
            return $product;
        });
        return response()->json(['message'=>'درخواست ثبت شد و کالا همراه پیشنهاد فروشنده ساخته شد.','data'=>$sellerProductRequest->fresh()->load(['seller','approvedProduct'])]);
    }
}
