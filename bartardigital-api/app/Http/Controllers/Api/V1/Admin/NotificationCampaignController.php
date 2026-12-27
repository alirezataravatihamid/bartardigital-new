<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreNotificationCampaignRequest;
use App\Models\NotificationCampaign;
use App\Services\Notification\CampaignService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class NotificationCampaignController extends Controller
{
    public function __construct(private CampaignService $service) {}

    public function index(): JsonResponse
    {
        return response()->json($this->service->paginate());
    }

    public function store(StoreNotificationCampaignRequest $request): JsonResponse
    {
        /** @var \App\Models\User $user */
        $user = $request->user();

        return response()->json([
            'data' => $this->service->create($user, $request->validated()),
        ], Response::HTTP_CREATED);
    }

    public function dispatch(Request $request, NotificationCampaign $campaign): JsonResponse
    {
        return response()->json([
            'data' => $this->service->dispatch($campaign),
        ]);
    }
}
