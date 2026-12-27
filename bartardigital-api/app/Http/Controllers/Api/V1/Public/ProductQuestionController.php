<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductQuestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ProductQuestionController extends Controller
{
    public function index(Product $product): JsonResponse
    {
        $questions = $product->questions()
            ->where('status', 'approved')
            ->with(['answers' => fn ($query) => $query->where('status', 'approved')->oldest()])
            ->latest()
            ->paginate(20);

        return response()->json([
            'data' => collect($questions->items())->map(fn (ProductQuestion $question) => $this->serialize($question)),
            'meta' => [
                'current_page' => $questions->currentPage(),
                'last_page' => $questions->lastPage(),
                'total' => $questions->total(),
            ],
        ]);
    }

    public function store(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'author_name' => [$request->user() ? 'nullable' : 'required', 'string', 'max:160'],
            'author_email' => ['nullable', 'email', 'max:190'],
            'body' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $question = $product->questions()->create([
            ...$data,
            'user_id' => $request->user()?->getKey(),
            'author_name' => $request->user()?->name ?? $data['author_name'],
            'status' => 'pending',
            'is_answered' => false,
        ]);

        return response()->json([
            'message' => 'پرسش شما ثبت شد و پس از بررسی نمایش داده می‌شود.',
            'data' => $this->serialize($question),
        ], 201);
    }

    private function serialize(ProductQuestion $question): array
    {
        return [
            'id' => $question->id,
            'author_name' => $question->author_name,
            'body' => $question->body,
            'is_answered' => (bool) $question->is_answered,
            'created_at' => $question->created_at?->toIso8601String(),
            'answers' => $question->relationLoaded('answers') ? $question->answers->map(fn ($answer) => [
                'id' => $answer->id,
                'author_name' => $answer->author_name,
                'body' => $answer->body,
                'is_official' => (bool) $answer->is_official,
                'created_at' => $answer->created_at?->toIso8601String(),
            ])->values() : [],
        ];
    }
}
