<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsField;
use App\Models\CmsFieldGroup;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

final readonly class CustomFieldService
{
    public function __construct(private ConnectionInterface $database) {}

    /** @return Collection<int, CmsFieldGroup> */
    public function allGroups(): Collection
    {
        return CmsFieldGroup::query()
            ->with('fields')
            ->orderBy('position')
            ->orderBy('name')
            ->get();
    }

    /** @param array<string, mixed> $data */
    public function createGroup(array $data): CmsFieldGroup
    {
        return CmsFieldGroup::query()->create($data)->load('fields');
    }

    /** @param array<string, mixed> $data */
    public function updateGroup(CmsFieldGroup $group, array $data): CmsFieldGroup
    {
        $group->update($data);

        return $group->fresh('fields');
    }

    public function deleteGroup(CmsFieldGroup $group): void
    {
        $group->delete();
    }

    /** @param array<string, mixed> $data */
    public function createField(CmsFieldGroup $group, array $data): CmsField
    {
        $this->ensureKeyIsUnique($group, $data['key']);

        return $group->fields()->create($data);
    }

    /** @param array<string, mixed> $data */
    public function updateField(CmsField $field, array $data): CmsField
    {
        $this->ensureKeyIsUnique($field->group, $data['key'], $field);
        $field->update($data);

        return $field->fresh('group');
    }

    public function deleteField(CmsField $field): void
    {
        $this->database->transaction(function () use ($field): void {
            $field->values()->delete();
            $field->delete();
        });
    }

    private function ensureKeyIsUnique(
        CmsFieldGroup $group,
        string $key,
        ?CmsField $except = null,
    ): void {
        $exists = $group->fields()
            ->where('key', $key)
            ->when(
                $except !== null,
                fn ($query) => $query->where('id', '!=', $except->getKey()),
            )
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'key' => 'کلید فیلد در این گروه قبلا استفاده شده است.',
            ]);
        }
    }
}
