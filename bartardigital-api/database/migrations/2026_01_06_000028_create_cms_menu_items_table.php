<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_menu_items', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('menu_id')->constrained('cms_menus')->cascadeOnDelete();
            $table->foreignUlid('parent_id')->nullable()->constrained('cms_menu_items')->cascadeOnDelete();
            $table->foreignUlid('content_id')->nullable()->constrained('cms_contents')->nullOnDelete();
            $table->string('label', 150);
            $table->string('url')->nullable();
            $table->string('target', 20)->default('_self');
            $table->json('css_classes')->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_menu_items');
    }
};
