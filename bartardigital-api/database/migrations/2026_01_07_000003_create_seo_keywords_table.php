<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seo_keywords', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->string('keyword');
            $table->boolean('is_primary')->default(false);
            $table->string('target_location')->nullable();
            $table->unsignedInteger('last_position')->nullable();
            $table->timestamp('checked_at')->nullable();
            $table->timestamps();
            $table->unique(['content_id', 'keyword'], 'uq_content_keyword');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seo_keywords');
    }
};
