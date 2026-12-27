<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\Notification\NotificationCenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class NotificationController extends Controller
{
    public function __construct(private NotificationCenter $center)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->center->paginate($request->user()));
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json(['count' => $this->center->unreadCount($request->user())]);
    }

    public function markRead(Request $request, string $notification): Response
    {
        $this->center->markRead($request->user(), $notification);
        return response()->noContent();
    }

    public function markAllRead(Request $request): Response
    {
        $this->center->markAllRead($request->user());
        return response()->noContent();
    }

    public function destroy(Request $request, string $notification): Response
    {
        $this->center->delete($request->user(), $notification);
        return response()->noContent();
    }
}
