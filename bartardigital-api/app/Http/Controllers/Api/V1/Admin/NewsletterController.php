<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\Cms\NewsletterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class NewsletterController extends Controller
{
    public function __construct(private NewsletterService $service) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = max(1, min((int) $request->integer('per_page', 30), 100));

        return response()->json($this->service->paginate($perPage));
    }
}
