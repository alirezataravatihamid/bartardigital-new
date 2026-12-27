<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_content_meta', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->string('meta_key', 190);
            $table->longText('meta_value')->nullable();
            $table->string('value_type', 30)->default('string');
            $table->timestamps();
            $table->unique(['content_id', 'meta_key'], 'uq_content_meta_key');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_content_meta');
    }
};
