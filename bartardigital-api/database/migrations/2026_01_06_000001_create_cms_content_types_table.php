<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_content_types', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('name', 100);
            $table->string('key', 80)->unique();
            $table->string('singular_label', 100);
            $table->string('plural_label', 100);
            $table->string('route_prefix', 100)->unique();
            $table->boolean('is_public')->default(true);
            $table->boolean('is_hierarchical')->default(false);
            $table->json('supports');
            $table->json('settings')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_content_types');
    }
};
