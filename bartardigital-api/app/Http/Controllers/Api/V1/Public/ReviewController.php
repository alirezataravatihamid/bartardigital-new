<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ReviewController extends Controller
{
    public function latest(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 12), 1), 40);

        $reviews = ProductReview::query()
            ->with(['product:id,name,slug,thumbnail_path', 'user:id,name'])
            ->where('status', 'approved')
            ->latest()
            ->paginate($perPage)
            ->through(fn (ProductReview $review): array => $this->serialize($review));

        return response()->json($reviews);
    }

    public function index(Product $product): JsonResponse
    {
        $query = ProductReview::query()
            ->with('user:id,name')
            ->where('product_id', $product->id)
            ->where('status', 'approved');

        $reviews = $query->latest()->paginate(20)->through(
            fn (ProductReview $review): array => $this->serialize($review),
        );

        return response()->json([
            ...$reviews->toArray(),
            'summary' => [
                'average' => (float) (clone $query)->avg('rating'),
                'count' => (clone $query)->count(),
            ],
        ]);
    }

    public function store(Request $request, Product $product): JsonResponse
    {
        abort_unless($product->allow_reviews, 422, 'ثبت دیدگاه برای این محصول غیرفعال است.');

        $data = $request->validate([
            'author_name' => ['required_without:user_id', 'nullable', 'string', 'max:150'],
            'author_email' => ['nullable', 'email'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'title' => ['nullable', 'string', 'max:180'],
            'body' => ['required', 'string', 'max:5000'],
            'pros' => ['nullable', 'array'],
            'pros.*' => ['string', 'max:250'],
            'cons' => ['nullable', 'array'],
            'cons.*' => ['string', 'max:250'],
        ]);

        $user = $request->user();
        $verifiedPurchase = $user !== null && OrderItem::query()
            ->whereHas('order', fn ($query) => $query
                ->where('user_id', $user->id)
                ->whereIn('status', ['processing', 'shipped', 'completed']))
            ->whereHas('offer.variant', fn ($query) => $query->where('product_id', $product->id))
            ->exists();

        $review = ProductReview::query()->create([
            ...$data,
            'product_id' => $product->id,
            'user_id' => $user?->id,
            'author_name' => $user?->name ?? $data['author_name'],
            'author_email' => $user?->email ?? ($data['author_email'] ?? null),
            'status' => 'pending',
            'is_verified_purchase' => $verifiedPurchase,
        ]);

        return response()->json([
            'message' => 'دیدگاه پس از بررسی منتشر می‌شود.',
            'data' => $this->serialize($review),
        ], 201);
    }

    /** @return array<string, mixed> */
    private function serialize(ProductReview $review): array
    {
        return [
            'id' => $review->id,
            'author_name' => $review->user?->name ?? $review->author_name,
            'rating' => $review->rating,
            'title' => $review->title,
            'body' => $review->body,
            'pros' => $review->pros ?? [],
            'cons' => $review->cons ?? [],
            'is_verified_purchase' => $review->is_verified_purchase,
            'created_at' => $review->created_at?->toIso8601String(),
            'product' => $review->relationLoaded('product') && $review->product !== null
                ? [
                    'id' => $review->product->id,
                    'name' => $review->product->name,
                    'slug' => $review->product->slug,
                    'thumbnail_path' => $review->product->thumbnail_path,
                ]
                : null,
        ];
    }
}
