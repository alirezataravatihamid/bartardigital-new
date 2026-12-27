<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_comment_meta', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('comment_id')->constrained('cms_comments')->cascadeOnDelete();
            $table->string('meta_key', 190);
            $table->longText('meta_value')->nullable();
            $table->timestamps();
            $table->unique(['comment_id', 'meta_key'], 'uq_comment_meta_key');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_comment_meta');
    }
};
