<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Actions\Notification\RegisterDeviceToken;
use App\Http\Controllers\Controller;
use App\Http\Requests\Notification\RegisterDeviceRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class DeviceTokenController extends Controller
{
    public function store(RegisterDeviceRequest $request, RegisterDeviceToken $action): JsonResponse
    {
        return response()->json(['data' => $action->execute($request->user(), $request->validated())], 201);
    }

    public function destroy(Request $request, string $tokenHash, RegisterDeviceToken $action): Response
    {
        $action->revoke($request->user(), $tokenHash);
        return response()->noContent();
    }
}
