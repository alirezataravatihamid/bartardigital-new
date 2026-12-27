<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreRedirectRequest;
use App\Http\Requests\Admin\UpdateRedirectRequest;
use App\Models\SeoRedirect;
use App\Models\User;
use App\Queries\Seo\RedirectQuery;
use App\Services\Seo\RedirectService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class RedirectController extends Controller
{
    public function __construct(
        private RedirectQuery $query,
        private RedirectService $service,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json($this->query->paginate());
    }

    public function store(StoreRedirectRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json([
            'data' => $this->service->create(
                $user,
                $request->validated(),
            ),
        ], Response::HTTP_CREATED);
    }

    public function update(
        UpdateRedirectRequest $request,
        SeoRedirect $redirect,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->update(
                $redirect,
                $request->validated(),
            ),
        ]);
    }

    public function destroy(SeoRedirect $redirect): Response
    {
        $this->service->delete($redirect);

        return response()->noContent();
    }
}
