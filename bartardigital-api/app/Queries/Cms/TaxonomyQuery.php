<?php

declare(strict_types=1);

namespace App\Queries\Cms;

use App\Models\CmsTaxonomy;
use App\Models\CmsTermTaxonomy;
use Illuminate\Support\Collection;

final class TaxonomyQuery
{
    public function publicTerms(string $taxonomy): Collection
    {
        $model = CmsTaxonomy::query()->where('key', $taxonomy)->where('is_public', true)->firstOrFail();
        return CmsTermTaxonomy::query()->where('taxonomy_id', $model->id)->with(['term', 'taxonomy'])->orderByDesc('content_count')->get();
    }

    public function all(): Collection
    {
        return CmsTaxonomy::query()->with(['terms.term', 'terms.parent.term'])->get();
    }
}
