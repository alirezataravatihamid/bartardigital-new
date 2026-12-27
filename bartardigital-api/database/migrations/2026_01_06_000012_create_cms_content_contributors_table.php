<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_content_contributors', function (Blueprint $table): void {
            $table->foreignUlid('content_id')->constrained('cms_contents')->cascadeOnDelete();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('role', 60)->default('contributor');
            $table->unsignedInteger('position')->default(0);
            $table->primary(['content_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_content_contributors');
    }
};
