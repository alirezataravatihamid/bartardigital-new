<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_content_revisions', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->foreignUlid('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('revision_number');
            $table->json('snapshot');
            $table->string('change_summary')->nullable();
            $table->timestamps();
            $table->unique(['content_id', 'revision_number'], 'uq_content_revision_number');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_content_revisions');
    }
};
