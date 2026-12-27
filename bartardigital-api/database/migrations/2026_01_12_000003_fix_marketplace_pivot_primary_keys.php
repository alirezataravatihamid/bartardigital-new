<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->repairPivot('product_warranty', ['product_id', 'warranty_id']);
        $this->repairPivot('shipping_method_zone', ['shipping_method_id', 'shipping_zone_id']);
    }

    public function down(): void
    {
        // Intentionally left empty. Restoring a synthetic ULID primary key on a
        // many-to-many pivot would reintroduce the sync/attach failure fixed here.
    }

    /** @param list<string> $columns */
    private function repairPivot(string $tableName, array $columns): void
    {
        if (! Schema::hasTable($tableName) || ! Schema::hasColumn($tableName, 'id')) {
            return;
        }

        Schema::table($tableName, function (Blueprint $table): void {
            $table->dropPrimary();
        });

        Schema::table($tableName, function (Blueprint $table): void {
            $table->dropColumn('id');
        });

        Schema::table($tableName, function (Blueprint $table) use ($columns): void {
            $table->primary($columns);
        });

        Schema::table($tableName, function (Blueprint $table) use ($columns): void {
            $table->dropUnique($columns);
        });
    }
};
