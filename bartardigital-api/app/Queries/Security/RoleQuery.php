<?php

declare(strict_types=1);

namespace App\Queries\Security;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Support\Collection;

final class RoleQuery
{
    /**
     * @return Collection<int, Role>
     */
    public function roles(): Collection
    {
        return Role::query()
            ->withCount('users')
            ->with('permissions:id,name,slug,group')
            ->orderByDesc('is_system')
            ->orderBy('name')
            ->get();
    }

    /**
     * @return Collection<string, Collection<int, Permission>>
     */
    public function permissions(): Collection
    {
        return Permission::query()
            ->orderBy('group')
            ->orderBy('name')
            ->get()
            ->groupBy('group');
    }
}
