<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_fields', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('field_group_id')->constrained('cms_field_groups')->cascadeOnDelete();
            $table->string('label', 150);
            $table->string('key', 100);
            $table->string('type', 60);
            $table->text('instructions')->nullable();
            $table->boolean('is_required')->default(false);
            $table->json('settings')->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
            $table->unique(['field_group_id', 'key'], 'uq_field_group_key');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_fields');
    }
};
