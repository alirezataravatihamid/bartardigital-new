<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Notification\UpdateNotificationPreferencesRequest;
use App\Models\User;
use App\Services\Notification\PreferenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class NotificationPreferenceController extends Controller
{
    public function __construct(private PreferenceService $service) {}

    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json([
            'data' => $this->service->all($user),
        ]);
    }

    public function update(
        UpdateNotificationPreferencesRequest $request,
    ): JsonResponse {
        /** @var User $user */
        $user = $request->user();

        return response()->json([
            'data' => $this->service->update(
                $user,
                $request->validated('preferences'),
            ),
        ]);
    }
}
