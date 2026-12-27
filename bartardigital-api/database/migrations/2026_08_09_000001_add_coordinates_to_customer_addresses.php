<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('customer_addresses')) return;
        $hasLatitude = Schema::hasColumn('customer_addresses', 'latitude');
        $hasLongitude = Schema::hasColumn('customer_addresses', 'longitude');
        if ($hasLatitude && $hasLongitude) return;

        Schema::table('customer_addresses', function (Blueprint $table) use ($hasLatitude, $hasLongitude): void {
            if (! $hasLatitude) $table->decimal('latitude', 10, 7)->nullable()->after('address');
            if (! $hasLongitude) $table->decimal('longitude', 10, 7)->nullable()->after($hasLatitude ? 'latitude' : 'latitude');
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('customer_addresses')) return;
        $columns = [];
        if (Schema::hasColumn('customer_addresses', 'latitude')) $columns[] = 'latitude';
        if (Schema::hasColumn('customer_addresses', 'longitude')) $columns[] = 'longitude';
        if ($columns === []) return;
        Schema::table('customer_addresses', fn (Blueprint $table) => $table->dropColumn($columns));
    }
};
