<?php

declare(strict_types=1);

namespace App\Services\Security;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Validation\ValidationException;

final readonly class RoleService
{
    public function __construct(private ConnectionInterface $database) {}

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): Role
    {
        return $this->database->transaction(function () use ($data): Role {
            $role = Role::query()->create([
                'name' => $data['name'],
                'slug' => $data['slug'],
                'description' => $data['description'] ?? null,
                'avatar_path' => $data['avatar_path'] ?? null,
                'color' => $data['color'] ?? '#4377bf',
                'is_system' => false,
            ]);

            $role->permissions()->sync($data['permission_ids'] ?? []);

            return $role->load('permissions');
        });
    }

    /**
     * @param array<string, mixed> $data
     */
    public function update(Role $role, array $data): Role
    {
        return $this->database->transaction(function () use ($role, $data): Role {
            $role->update([
                'name' => $data['name'] ?? $role->name,
                'description' => array_key_exists('description', $data)
                    ? $data['description']
                    : $role->description,
                'avatar_path' => array_key_exists('avatar_path', $data) ? $data['avatar_path'] : $role->avatar_path,
                'color' => $data['color'] ?? $role->color,
            ]);

            if (array_key_exists('permission_ids', $data)) {
                $role->permissions()->sync($data['permission_ids']);
            }

            return $role->fresh('permissions');
        });
    }

    public function delete(Role $role): void
    {
        if ($role->is_system) {
            throw ValidationException::withMessages([
                'role' => 'نقش سیستمی قابل حذف نیست.',
            ]);
        }

        if ($role->users()->exists()) {
            throw ValidationException::withMessages([
                'role' => 'ابتدا نقش را از کاربران حذف کنید.',
            ]);
        }

        $role->delete();
    }

    /**
     * @param list<string> $roleIds
     */
    public function assign(User $user, array $roleIds, ?string $expiresAt = null): User
    {
        $assignments = [];

        foreach ($roleIds as $roleId) {
            $assignments[$roleId] = ['expires_at' => $expiresAt];
        }

        $user->roles()->sync($assignments);

        return $user->load('roles');
    }

    public function grant(User $user, string $permissionId, ?string $expiresAt = null): User
    {
        $user->directPermissions()->syncWithoutDetaching([
            $permissionId => ['expires_at' => $expiresAt],
        ]);

        return $user->load('directPermissions');
    }

    public function deny(User $user, string $permissionId, ?string $expiresAt = null): User
    {
        $user->deniedPermissions()->syncWithoutDetaching([
            $permissionId => ['expires_at' => $expiresAt],
        ]);

        return $user->load('deniedPermissions');
    }
}
