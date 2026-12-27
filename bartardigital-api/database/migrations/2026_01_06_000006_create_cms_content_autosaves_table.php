<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_content_autosaves', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->json('snapshot');
            $table->timestamps();
            $table->unique(['content_id', 'user_id'], 'uq_content_user_autosave');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_content_autosaves');
    }
};
