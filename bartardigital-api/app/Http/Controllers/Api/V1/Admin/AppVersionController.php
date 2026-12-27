<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateAppVersionRequest;
use App\Models\AppVersion;
use App\Queries\Platform\AppVersionQuery;
use App\Services\Version\AppVersionAdminService;
use Illuminate\Http\JsonResponse;

final class AppVersionController extends Controller
{
    public function __construct(
        private AppVersionQuery $query,
        private AppVersionAdminService $service,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->query->all(),
        ]);
    }

    public function update(
        UpdateAppVersionRequest $request,
        AppVersion $appVersion,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->update(
                $appVersion,
                $request->validated(),
            ),
        ]);
    }
}
