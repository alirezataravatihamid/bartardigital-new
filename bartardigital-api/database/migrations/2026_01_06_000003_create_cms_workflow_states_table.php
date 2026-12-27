<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_workflow_states', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('workflow_id')->constrained('cms_workflows')->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('key', 80);
            $table->string('color', 20)->nullable();
            $table->boolean('is_initial')->default(false);
            $table->boolean('is_published')->default(false);
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
            $table->unique(['workflow_id', 'key'], 'uq_workflow_state');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_workflow_states');
    }
};
