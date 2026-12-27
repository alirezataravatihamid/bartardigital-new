<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductAnswer;
use App\Models\ProductQuestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ProductQuestionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $questions = ProductQuestion::query()
            ->with(['product:id,name,slug', 'answers'])
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->latest()->paginate(30);

        return response()->json([
            'data' => collect($questions->items())->map(fn ($question) => [
                'id' => $question->id,
                'author_name' => $question->author_name,
                'author_email' => $question->author_email,
                'body' => $question->body,
                'status' => $question->status,
                'is_answered' => (bool) $question->is_answered,
                'created_at' => $question->created_at?->toIso8601String(),
                'product' => $question->product,
                'answers' => $question->answers,
            ]),
            'meta' => ['current_page' => $questions->currentPage(), 'last_page' => $questions->lastPage(), 'total' => $questions->total()],
        ]);
    }

    public function update(Request $request, ProductQuestion $question): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:pending,approved,rejected,spam']]);
        $question->update($data);
        return response()->json(['message' => 'وضعیت پرسش به‌روزرسانی شد.']);
    }

    public function answer(Request $request, ProductQuestion $question): JsonResponse
    {
        $data = $request->validate(['body' => ['required', 'string', 'min:2', 'max:3000']]);
        $answer = ProductAnswer::query()->create([
            'question_id' => $question->id,
            'user_id' => $request->user()?->getKey(),
            'author_name' => $request->user()?->name ?? 'برتر دیجیتال',
            'body' => $data['body'],
            'status' => 'approved',
            'is_official' => true,
        ]);
        $question->update(['status' => 'approved', 'is_answered' => true]);
        return response()->json(['message' => 'پاسخ رسمی ثبت شد.', 'data' => $answer], 201);
    }
}
