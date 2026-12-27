<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_content_media', function (Blueprint $table): void {
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->foreignUlid('media_id')->constrained('cms_media')->cascadeOnDelete();
            $table->string('role', 60)->default('attachment');
            $table->unsignedInteger('position')->default(0);
            $table->primary(['content_id', 'media_id', 'role']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_content_media');
    }
};
