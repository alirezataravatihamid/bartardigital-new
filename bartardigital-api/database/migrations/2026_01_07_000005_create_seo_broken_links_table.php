<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seo_broken_links', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('content_id')->nullable()->constrained('cms_contents')->cascadeOnDelete();
            $table->string('url');
            $table->unsignedSmallInteger('http_status')->nullable();
            $table->string('link_text')->nullable();
            $table->string('source_url')->nullable();
            $table->timestamp('first_detected_at');
            $table->timestamp('last_checked_at')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
            $table->index(['resolved_at', 'last_checked_at'], 'idx_broken_links_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seo_broken_links');
    }
};
