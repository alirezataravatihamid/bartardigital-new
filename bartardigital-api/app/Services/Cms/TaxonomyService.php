<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsTaxonomy;
use App\Models\CmsTerm;
use App\Models\CmsTermTaxonomy;
use App\Services\SlugService;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Validation\ValidationException;

final readonly class TaxonomyService
{
    public function __construct(
        private ConnectionInterface $database,
        private SlugService $slugs,
    ) {}

    /**
     * @param array<string, mixed> $data
     */
    public function createTerm(
        CmsTaxonomy $taxonomy,
        array $data,
    ): CmsTermTaxonomy {
        return $this->database->transaction(function () use ($taxonomy, $data): CmsTermTaxonomy {
            $this->ensureParentBelongsToTaxonomy(
                taxonomy: $taxonomy,
                parentId: $data['parent_id'] ?? null,
            );

            $slug = $this->slugs->normalize($data['slug'] ?? $data['name']);
            $term = CmsTerm::query()->firstOrCreate(
                ['slug' => $slug],
                [
                    'name' => $data['name'],
                    'description' => $data['description'] ?? null,
                ],
            );

            return CmsTermTaxonomy::query()->create([
                'taxonomy_id' => $taxonomy->id,
                'term_id' => $term->id,
                'parent_id' => $data['parent_id'] ?? null,
            ])->load(['term', 'taxonomy', 'parent.term']);
        });
    }

    /**
     * @param array<string, mixed> $data
     */
    public function updateTerm(
        CmsTermTaxonomy $termTaxonomy,
        array $data,
    ): CmsTermTaxonomy {
        return $this->database->transaction(function () use ($termTaxonomy, $data): CmsTermTaxonomy {
            $parentId = $data['parent_id'] ?? null;

            if ($parentId === $termTaxonomy->id) {
                throw ValidationException::withMessages([
                    'parent_id' => 'یک دسته نمی‌تواند والد خودش باشد.',
                ]);
            }

            $this->ensureParentBelongsToTaxonomy(
                taxonomy: $termTaxonomy->taxonomy,
                parentId: $parentId,
            );

            $termTaxonomy->term->update([
                'name' => $data['name'],
                'slug' => $this->slugs->normalize($data['slug'] ?? $data['name']),
                'description' => $data['description'] ?? null,
            ]);
            $termTaxonomy->update(['parent_id' => $parentId]);

            return $termTaxonomy->fresh(['term', 'taxonomy', 'parent.term']);
        });
    }

    public function deleteTerm(CmsTermTaxonomy $termTaxonomy): void
    {
        $this->database->transaction(function () use ($termTaxonomy): void {
            $term = $termTaxonomy->term;

            $termTaxonomy->children()->update(['parent_id' => $termTaxonomy->parent_id]);
            $termTaxonomy->delete();

            if (! $term->taxonomies()->exists()) {
                $term->delete();
            }
        });
    }

    private function ensureParentBelongsToTaxonomy(
        CmsTaxonomy $taxonomy,
        ?string $parentId,
    ): void {
        if ($parentId === null) {
            return;
        }

        $isValid = CmsTermTaxonomy::query()
            ->whereKey($parentId)
            ->where('taxonomy_id', $taxonomy->id)
            ->exists();

        if (! $isValid) {
            throw ValidationException::withMessages([
                'parent_id' => 'والد انتخاب‌شده متعلق به این Taxonomy نیست.',
            ]);
        }
    }
}
