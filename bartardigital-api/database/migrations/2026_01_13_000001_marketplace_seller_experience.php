<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sellers', function (Blueprint $table): void {
            if (! Schema::hasColumn('sellers', 'rating_average')) $table->decimal('rating_average', 3, 2)->default(5)->after('commission_rate');
            if (! Schema::hasColumn('sellers', 'rating_count')) $table->unsignedInteger('rating_count')->default(0)->after('rating_average');
            if (! Schema::hasColumn('sellers', 'satisfaction_rate')) $table->decimal('satisfaction_rate', 5, 2)->default(100)->after('rating_count');
            if (! Schema::hasColumn('sellers', 'on_time_delivery_rate')) $table->decimal('on_time_delivery_rate', 5, 2)->default(100)->after('satisfaction_rate');
            if (! Schema::hasColumn('sellers', 'successful_orders')) $table->unsignedInteger('successful_orders')->default(0)->after('on_time_delivery_rate');
            if (! Schema::hasColumn('sellers', 'performance_badge')) $table->string('performance_badge', 80)->nullable()->after('successful_orders');
        });

        Schema::create('seller_product_requests', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('seller_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('category_id')->constrained('product_categories')->restrictOnDelete();
            $table->foreignUlid('brand_id')->nullable()->constrained('brands')->nullOnDelete();
            $table->foreignUlid('approved_product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('name', 250);
            $table->string('sku', 100)->nullable();
            $table->text('short_description')->nullable();
            $table->longText('description')->nullable();
            $table->string('thumbnail_path')->nullable();
            $table->json('gallery')->nullable();
            $table->json('attributes')->nullable();
            $table->json('variants')->nullable();
            $table->string('status', 30)->default('pending')->index();
            $table->text('admin_note')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('seller_reviews', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('seller_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUlid('order_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->unsignedTinyInteger('delivery_rating')->nullable();
            $table->unsignedTinyInteger('packaging_rating')->nullable();
            $table->text('body')->nullable();
            $table->string('status', 30)->default('approved')->index();
            $table->timestamps();
            $table->unique(['seller_id', 'user_id', 'order_id'], 'uq_seller_review_order');
        });

        Schema::create('seller_shipments', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('seller_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('order_id')->constrained()->cascadeOnDelete();
            $table->string('status', 30)->default('preparing')->index();
            $table->string('carrier_name', 120)->nullable();
            $table->string('tracking_code', 160)->nullable();
            $table->text('note')->nullable();
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamps();
            $table->unique(['seller_id', 'order_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seller_shipments');
        Schema::dropIfExists('seller_reviews');
        Schema::dropIfExists('seller_product_requests');
        Schema::table('sellers', function (Blueprint $table): void {
            foreach (['rating_average','rating_count','satisfaction_rate','on_time_delivery_rate','successful_orders','performance_badge'] as $column) {
                if (Schema::hasColumn('sellers', $column)) $table->dropColumn($column);
            }
        });
    }
};
