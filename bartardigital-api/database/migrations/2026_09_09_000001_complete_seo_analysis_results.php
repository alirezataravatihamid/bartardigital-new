<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('seo_analyses', function (Blueprint $table): void {
            $table->unsignedTinyInteger('overall_score')->default(0);
            $table->string('grade', 40)->nullable();
            $table->json('recommendations')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('seo_analyses', function (Blueprint $table): void {
            $table->dropColumn(['overall_score', 'grade', 'recommendations']);
        });
    }
};
