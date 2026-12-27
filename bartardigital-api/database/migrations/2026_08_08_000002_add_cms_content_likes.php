<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_content_likes', function (Blueprint $table): void {
            $table->id();
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->char('visitor_hash', 64)->index();
            $table->timestamp('liked_at')->index();
            $table->unique(['content_id', 'visitor_hash'], 'uq_cms_content_like_visitor');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_content_likes');
    }
};
