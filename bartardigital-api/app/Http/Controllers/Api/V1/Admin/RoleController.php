<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AssignRolesRequest;
use App\Http\Requests\Admin\SetUserPermissionRequest;
use App\Http\Requests\Admin\StoreRoleRequest;
use App\Http\Requests\Admin\UpdateRoleRequest;
use App\Models\Role;
use App\Models\User;
use App\Queries\Security\RoleQuery;
use App\Services\Security\RoleService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

final class RoleController extends Controller
{
    public function __construct(
        private RoleQuery $query,
        private RoleService $service,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'roles' => $this->query->roles(),
            'permission_groups' => $this->query->permissions(),
        ]);
    }

    public function store(StoreRoleRequest $request): JsonResponse
    {
        return response()->json([
            'data' => $this->service->create($request->validated()),
        ], Response::HTTP_CREATED);
    }

    public function update(UpdateRoleRequest $request, Role $role): JsonResponse
    {
        return response()->json([
            'data' => $this->service->update($role, $request->validated()),
        ]);
    }

    public function destroy(Role $role): Response
    {
        $this->service->delete($role);

        return response()->noContent();
    }

    public function assignRoles(AssignRolesRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'data' => $this->service->assign(
                user: $user,
                roleIds: $data['role_ids'],
                expiresAt: $data['expires_at'] ?? null,
            ),
        ]);
    }

    public function grantPermission(SetUserPermissionRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'data' => $this->service->grant(
                user: $user,
                permissionId: $data['permission_id'],
                expiresAt: $data['expires_at'] ?? null,
            ),
        ]);
    }

    public function denyPermission(SetUserPermissionRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'data' => $this->service->deny(
                user: $user,
                permissionId: $data['permission_id'],
                expiresAt: $data['expires_at'] ?? null,
            ),
        ]);
    }
}
