<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsTemplate;
use Illuminate\Support\Collection;

final class TemplateService
{
    /** @return Collection<int, CmsTemplate> */
    public function all(): Collection
    {
        return CmsTemplate::query()
            ->with('contentType')
            ->orderBy('name')
            ->get();
    }

    /** @param array<string, mixed> $data */
    public function create(array $data): CmsTemplate
    {
        return CmsTemplate::query()->create($data)->load('contentType');
    }

    /** @param array<string, mixed> $data */
    public function update(CmsTemplate $template, array $data): CmsTemplate
    {
        $template->update($data);

        return $template->fresh('contentType');
    }

    public function delete(CmsTemplate $template): void
    {
        $template->delete();
    }
}
