<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_content_terms', function (Blueprint $table): void {
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->foreignUlid('term_taxonomy_id')->constrained('cms_term_taxonomy')->cascadeOnDelete();
            $table->unsignedInteger('position')->default(0);
            $table->primary(['content_id', 'term_taxonomy_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_content_terms');
    }
};
