<?php

declare(strict_types=1);

namespace App\Services\Catalog;

use App\Models\Product;
use Illuminate\Support\Facades\DB;

final class ProductAdminService
{
    /**
     * @param list<string> $ids
     * @param array<string, mixed> $changes
     */
    public function bulkUpdate(array $ids, array $changes): int
    {
        return DB::transaction(function () use ($ids, $changes): int {
            return Product::query()
                ->whereIn('id', $ids)
                ->update($changes);
        });
    }
}
