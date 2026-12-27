<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_workflow_transitions', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('workflow_id')->constrained('cms_workflows')->cascadeOnDelete();
            $table->foreignUlid('from_state_id')->constrained('cms_workflow_states')->cascadeOnDelete();
            $table->foreignUlid('to_state_id')->constrained('cms_workflow_states')->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('required_permission')->nullable();
            $table->timestamps();
            $table->unique(['from_state_id', 'to_state_id'], 'uq_workflow_transition');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_workflow_transitions');
    }
};
