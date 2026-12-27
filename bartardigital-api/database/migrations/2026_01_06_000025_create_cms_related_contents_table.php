<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_related_contents', function (Blueprint $table): void {
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->foreignUlid('related_content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->string('relation_type', 60)->default('related');
            $table->unsignedInteger('position')->default(0);
            $table->primary(['content_id', 'related_content_id', 'relation_type'], 'pk_related_contents');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_related_contents');
    }
};
