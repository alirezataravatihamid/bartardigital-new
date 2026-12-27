<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seller_offers', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('seller_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('variant_id')->constrained('product_variants')->cascadeOnDelete();
            $table->string('seller_sku', 100)->nullable();
            $table->unsignedBigInteger('price');
            $table->unsignedBigInteger('compare_at_price')->nullable();
            $table->string('warranty')->nullable();
            $table->string('status', 30)->default('active')->index();
            $table->timestamps();
            $table->unique(['seller_id', 'variant_id'], 'uq_seller_variant_offer');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seller_offers');
    }
};
