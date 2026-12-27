<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateSettingsRequest;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;

final class SettingsController extends Controller
{
    public function __construct(private SettingsService $settings) {}

    public function public(): JsonResponse
    {
        return response()->json(['data' => $this->settings->public()]);
    }

    public function group(string $group): JsonResponse
    {
        return response()->json(['data' => $this->settings->group($group)]);
    }

    public function update(UpdateSettingsRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->settings->update($request->validated('items'))]);
    }
}
