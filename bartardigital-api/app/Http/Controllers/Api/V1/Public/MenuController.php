<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Services\Cms\MenuService;
use Illuminate\Http\JsonResponse;

final class MenuController extends Controller
{
    public function __construct(private MenuService $service) {}

    public function __invoke(string $location): JsonResponse
    {
        return response()->json([
            'data' => $this->service->byLocation($location),
        ]);
    }
}
