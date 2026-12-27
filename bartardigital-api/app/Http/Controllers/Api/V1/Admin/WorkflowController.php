<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreWorkflowRequest;
use App\Http\Requests\Admin\StoreWorkflowStateRequest;
use App\Http\Requests\Admin\StoreWorkflowTransitionRequest;
use App\Http\Requests\Admin\TransitionContentRequest;
use App\Http\Resources\CmsContentResource;
use App\Models\CmsContent;
use App\Models\CmsWorkflow;
use App\Models\CmsWorkflowTransition;
use App\Models\User;
use App\Services\Cms\WorkflowService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class WorkflowController extends Controller
{
    public function __construct(private WorkflowService $service) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->service->all(),
        ]);
    }

    public function store(StoreWorkflowRequest $request): JsonResponse
    {
        return response()->json([
            'data' => $this->service->createWorkflow($request->validated()),
        ], Response::HTTP_CREATED);
    }

    public function storeState(
        StoreWorkflowStateRequest $request,
        CmsWorkflow $workflow,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->createState(
                $workflow,
                $request->validated(),
            ),
        ], Response::HTTP_CREATED);
    }

    public function storeTransition(
        StoreWorkflowTransitionRequest $request,
        CmsWorkflow $workflow,
    ): JsonResponse {
        return response()->json([
            'data' => $this->service->createTransition(
                $workflow,
                $request->validated(),
            ),
        ], Response::HTTP_CREATED);
    }

    public function transitionContent(
        TransitionContentRequest $request,
        CmsContent $content,
        CmsWorkflowTransition $transition,
    ): CmsContentResource {
        /** @var User $user */
        $user = $request->user();

        return new CmsContentResource(
            $this->service->transition(
                content: $content,
                transition: $transition,
                user: $user,
                note: $request->validated('note'),
            ),
        );
    }
}
