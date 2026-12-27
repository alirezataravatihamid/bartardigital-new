<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('product_variants', 'image_path')) {
            Schema::table('product_variants', fn (Blueprint $table) => $table->string('image_path')->nullable()->after('attributes'));
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('product_variants', 'image_path')) {
            Schema::table('product_variants', fn (Blueprint $table) => $table->dropColumn('image_path'));
        }
    }
};
