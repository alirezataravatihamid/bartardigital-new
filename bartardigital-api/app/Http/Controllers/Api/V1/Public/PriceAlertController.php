<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\PriceAlert;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class PriceAlertController extends Controller
{
    public function store(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'variant_id' => [
                'nullable',
                Rule::exists('product_variants', 'id')->where(fn ($query) => $query->where('product_id', $product->id)),
            ],
            'mobile' => ['nullable', 'string', 'max:30', 'required_without:email'],
            'email' => ['nullable', 'email', 'max:190', 'required_without:mobile'],
            'target_price' => ['nullable', 'integer', 'min:0'],
            'notify_on_available' => ['sometimes', 'boolean'],
        ]);

        $alert = PriceAlert::query()->create([
            ...$data,
            'product_id' => $product->id,
            'user_id' => $request->user()?->getKey(),
            'notify_on_available' => $data['notify_on_available'] ?? true,
            'is_active' => true,
        ]);

        return response()->json(['message' => 'هشدار قیمت و موجودی فعال شد.', 'data' => ['id' => $alert->id]], 201);
    }
}
