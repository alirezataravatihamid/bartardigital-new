<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsMenu;
use App\Models\CmsMenuItem;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

final class MenuService
{
    /** @return Collection<int, CmsMenu> */
    public function all(): Collection
    {
        return CmsMenu::query()
            ->with('items.children.content')
            ->orderBy('name')
            ->get();
    }

    public function byLocation(string $location): CmsMenu
    {
        return CmsMenu::query()
            ->where('location', $location)
            ->with('items.children.content')
            ->firstOrFail();
    }

    /** @param array<string, mixed> $data */
    public function create(array $data): CmsMenu
    {
        return CmsMenu::query()->create($data)->load('items');
    }

    /** @param array<string, mixed> $data */
    public function update(CmsMenu $menu, array $data): CmsMenu
    {
        $menu->update($data);

        return $menu->fresh('items.children.content');
    }

    public function delete(CmsMenu $menu): void
    {
        $menu->delete();
    }

    /** @param array<string, mixed> $data */
    public function createItem(CmsMenu $menu, array $data): CmsMenuItem
    {
        $this->ensureParentBelongsToMenu($menu, $data['parent_id'] ?? null);

        return $menu->allItems()->create($data)->load(['content', 'children']);
    }

    /** @param array<string, mixed> $data */
    public function updateItem(CmsMenuItem $item, array $data): CmsMenuItem
    {
        if (($data['parent_id'] ?? null) === $item->getKey()) {
            throw ValidationException::withMessages([
                'parent_id' => 'یک آیتم نمی‌تواند والد خودش باشد.',
            ]);
        }

        $this->ensureParentBelongsToMenu($item->menu, $data['parent_id'] ?? null);
        $item->update($data);

        return $item->fresh(['content', 'children']);
    }

    public function deleteItem(CmsMenuItem $item): void
    {
        $item->children()->update(['parent_id' => $item->parent_id]);
        $item->delete();
    }

    private function ensureParentBelongsToMenu(CmsMenu $menu, ?string $parentId): void
    {
        if ($parentId === null) {
            return;
        }

        $exists = $menu->allItems()->whereKey($parentId)->exists();

        if (! $exists) {
            throw ValidationException::withMessages([
                'parent_id' => 'والد انتخاب‌شده متعلق به این منو نیست.',
            ]);
        }
    }
}
