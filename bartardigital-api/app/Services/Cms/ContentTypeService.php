<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsContentType;
use Illuminate\Support\Collection;

final class ContentTypeService
{
    public function all(): Collection
    {
        return CmsContentType::query()->orderBy('name')->get();
    }

    public function create(array $data): CmsContentType
    {
        return CmsContentType::query()->create($data);
    }

    public function update(CmsContentType $type, array $data): CmsContentType
    {
        $type->update($data);
        return $type->fresh();
    }

    public function delete(CmsContentType $type): void
    {
        abort_if($type->contents()->exists(), 422, 'نوع محتوای دارای محتوا قابل حذف نیست.');
        $type->delete();
    }
}
