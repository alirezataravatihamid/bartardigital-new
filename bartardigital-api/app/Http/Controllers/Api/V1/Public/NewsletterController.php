<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\SubscribeNewsletterRequest;
use App\Http\Requests\Cms\UnsubscribeNewsletterRequest;
use App\Services\Cms\NewsletterService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class NewsletterController extends Controller
{
    public function __construct(private NewsletterService $service) {}

    public function subscribe(SubscribeNewsletterRequest $request): JsonResponse
    {
        $subscriber = $this->service->subscribe($request->validated());

        return response()->json([
            'message' => 'درخواست عضویت ثبت شد.',
            'data' => [
                'email' => $subscriber->email,
                'status' => $subscriber->status,
            ],
        ], Response::HTTP_ACCEPTED);
    }

    public function confirm(string $token): JsonResponse
    {
        $subscriber = $this->service->confirm($token);

        return response()->json([
            'message' => 'عضویت خبرنامه پذیرش شد.',
            'data' => ['email' => $subscriber->email],
        ]);
    }

    public function unsubscribe(UnsubscribeNewsletterRequest $request): JsonResponse
    {
        $this->service->unsubscribe($request->validated('email'));

        return response()->json(['message' => 'عضویت خبرنامه لغو شد.']);
    }
}
