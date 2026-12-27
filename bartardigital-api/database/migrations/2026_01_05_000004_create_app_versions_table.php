<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('app_versions', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('app_name', 40);
            $table->string('platform', 20);
            $table->string('latest_version', 30);
            $table->string('minimum_version', 30);
            $table->boolean('force_update')->default(false);
            $table->boolean('maintenance')->default(false);
            $table->string('store_url')->nullable();
            $table->string('message')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->unique(['app_name', 'platform'], 'uq_app_platform_version');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('app_versions');
    }
};
