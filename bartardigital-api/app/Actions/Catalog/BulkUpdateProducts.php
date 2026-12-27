<?php

declare(strict_types=1);

namespace App\Actions\Catalog;

use App\Models\Product;
use Illuminate\Support\Facades\DB;

final class BulkUpdateProducts
{
    /**
     * @param list<string> $ids
     * @param array<string, mixed> $changes
     */
    public function execute(array $ids, array $changes): int
    {
        $allowed = array_intersect_key(
            $changes,
            array_flip(['category_id', 'brand_id', 'status', 'short_description', 'published_at']),
        );

        if ($allowed === []) {
            return 0;
        }

        return DB::transaction(function () use ($ids, $allowed): int {
            $updated = 0;

            Product::query()
                ->whereIn('id', $ids)
                ->orderBy('id')
                ->chunkById(500, function ($products) use (&$updated, $allowed): void {
                    foreach ($products as $product) {
                        $product->fill($allowed);
                        $product->save();
                        $updated++;
                    }
                }, 'products.id', 'products.id');

            return $updated;
        });
    }
}
