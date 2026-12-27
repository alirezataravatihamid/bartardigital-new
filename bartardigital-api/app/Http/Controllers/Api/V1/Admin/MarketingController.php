<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\MarketingContact;
use App\Services\Marketing\BrevoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MarketingController extends Controller
{
    public function __construct(private BrevoService $brevo) {}
    public function contacts(Request $request): JsonResponse
    {
        $rows = MarketingContact::query()->when($request->string('q')->toString(), fn ($q, $s) => $q->where('email', 'like', "%{$s}%"))
            ->when($request->string('status')->toString(), fn ($q, $s) => $q->where('status', $s))->latest()->paginate(min(200, max(1, $request->integer('per_page', 100))));
        return response()->json($rows);
    }
    public function sync(Request $request): JsonResponse
    {
        $data = $request->validate(['limit' => ['nullable', 'integer', 'min:1', 'max:500']]);
        return response()->json(['data' => $this->brevo->syncPending((int) ($data['limit'] ?? 100))]);
    }
}
