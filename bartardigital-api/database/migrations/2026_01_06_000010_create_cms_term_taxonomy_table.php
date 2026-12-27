<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_term_taxonomy', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('taxonomy_id')->constrained('cms_taxonomies')->cascadeOnDelete();
            $table->foreignUlid('term_id')->constrained('cms_terms')->cascadeOnDelete();
            $table->foreignUlid('parent_id')->nullable()->constrained('cms_term_taxonomy')->nullOnDelete();
            $table->unsignedBigInteger('content_count')->default(0);
            $table->timestamps();
            $table->unique(['taxonomy_id', 'term_id'], 'uq_taxonomy_term');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_term_taxonomy');
    }
};
