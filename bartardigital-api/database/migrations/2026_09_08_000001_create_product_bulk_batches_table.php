<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_bulk_batches', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('actor_id')->constrained('users')->cascadeOnDelete();
            $table->uuid('request_key');
            $table->string('payload_hash', 64);
            $table->string('status')->default('pending');
            $table->json('entries')->nullable();
            $table->json('result')->nullable();
            $table->timestamp('reverted_at')->nullable();
            $table->timestamps();
            $table->unique(['actor_id', 'request_key']);
            $table->index(['actor_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_bulk_batches');
    }
};
