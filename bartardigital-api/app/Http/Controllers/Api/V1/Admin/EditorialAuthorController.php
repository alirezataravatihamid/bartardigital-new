<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\CmsContent;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class EditorialAuthorController extends Controller
{
    public function index(): JsonResponse
    {
        $counts = CmsContent::query()
            ->selectRaw('author_id, COUNT(*) as contents_count, MAX(updated_at) as last_content_at')
            ->groupBy('author_id')
            ->get()
            ->keyBy('author_id');

        $users = User::query()
            ->whereIn('id', $counts->keys())
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'mobile', 'avatar_path', 'editorial_title', 'editorial_bio'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'mobile' => $user->mobile,
                'avatar_path' => $user->avatar_path,
                'editorial_title' => $user->editorial_title,
                'editorial_bio' => $user->editorial_bio,
                'contents_count' => (int) ($counts->get($user->id)?->contents_count ?? 0),
                'last_content_at' => $counts->get($user->id)?->last_content_at,
            ])
            ->values();

        return response()->json(['data' => $users]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        abort_unless(CmsContent::query()->where('author_id', $user->id)->exists(), 404);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'avatar_path' => ['nullable', 'string', 'max:1000'],
            'editorial_title' => ['nullable', 'string', 'max:160'],
            'editorial_bio' => ['nullable', 'string', 'max:3000'],
        ]);

        $user->update($data);

        return response()->json([
            'message' => 'پروفایل نویسنده بروزرسانی شد.',
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'mobile' => $user->mobile,
                'avatar_path' => $user->avatar_path,
                'editorial_title' => $user->editorial_title,
                'editorial_bio' => $user->editorial_bio,
            ],
        ]);
    }
}
