<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seo_analyses', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->ulidMorphs('analysable');
            $table->unsignedTinyInteger('seo_score')->default(0);
            $table->unsignedTinyInteger('readability_score')->default(0);
            $table->json('checks');
            $table->json('statistics')->nullable();
            $table->string('analyzer_version', 30);
            $table->timestamps();
            $table->index(['analysable_type', 'analysable_id', 'created_at'], 'idx_seo_analysis_history');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seo_analyses');
    }
};
