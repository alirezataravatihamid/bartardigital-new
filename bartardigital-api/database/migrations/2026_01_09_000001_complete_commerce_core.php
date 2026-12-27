<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->string('product_type', 30)->default('simple')->after('sku')->index();
            $table->string('thumbnail_path')->nullable()->after('description');
            $table->json('gallery')->nullable()->after('thumbnail_path');
            $table->json('dimensions')->nullable()->after('specifications');
            $table->text('purchase_note')->nullable()->after('dimensions');
            $table->boolean('is_featured')->default(false)->after('status')->index();
            $table->boolean('allow_reviews')->default(true)->after('is_featured');
            $table->boolean('is_virtual')->default(false)->after('allow_reviews');
            $table->boolean('is_downloadable')->default(false)->after('is_virtual');
            $table->json('download_files')->nullable()->after('is_downloadable');
        });

        Schema::table('product_categories', function (Blueprint $table): void {
            $table->string('image_path')->nullable()->after('description');
            $table->string('meta_title')->nullable()->after('image_path');
            $table->text('meta_description')->nullable()->after('meta_title');
        });

        Schema::table('brands', function (Blueprint $table): void {
            $table->string('meta_title')->nullable()->after('description');
            $table->text('meta_description')->nullable()->after('meta_title');
        });

        Schema::table('sellers', function (Blueprint $table): void {
            $table->string('email')->nullable()->after('legal_name');
            $table->string('mobile', 30)->nullable()->after('email');
            $table->string('logo_path')->nullable()->after('mobile');
            $table->text('description')->nullable()->after('logo_path');
            $table->json('address')->nullable()->after('description');
        });

        Schema::create('customer_addresses', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('title', 80)->default('آدرس من');
            $table->string('recipient_name', 150);
            $table->string('mobile', 30);
            $table->string('province', 100);
            $table->string('city', 100);
            $table->text('address');
            $table->string('postal_code', 20)->nullable();
            $table->string('national_id', 20)->nullable();
            $table->boolean('is_default')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('coupons', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('code', 80)->unique();
            $table->string('name', 160);
            $table->string('type', 20)->default('percent');
            $table->unsignedBigInteger('amount');
            $table->unsignedBigInteger('minimum_amount')->default(0);
            $table->unsignedBigInteger('maximum_discount')->nullable();
            $table->unsignedInteger('usage_limit')->nullable();
            $table->unsignedInteger('usage_limit_per_user')->nullable();
            $table->unsignedInteger('used_count')->default(0);
            $table->timestamp('starts_at')->nullable()->index();
            $table->timestamp('expires_at')->nullable()->index();
            $table->boolean('is_active')->default(true)->index();
            $table->json('conditions')->nullable();
            $table->timestamps();
        });

        Schema::create('shipping_methods', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('name', 140);
            $table->string('code', 80)->unique();
            $table->text('description')->nullable();
            $table->unsignedBigInteger('cost')->default(0);
            $table->unsignedBigInteger('free_above')->nullable();
            $table->unsignedInteger('estimated_days_min')->nullable();
            $table->unsignedInteger('estimated_days_max')->nullable();
            $table->json('zones')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->string('customer_name', 150)->nullable()->after('user_id');
            $table->string('email')->nullable()->after('customer_name');
            $table->string('mobile', 30)->nullable()->after('email');
            $table->foreignUlid('coupon_id')->nullable()->after('mobile')->constrained('coupons')->nullOnDelete();
            $table->foreignUlid('shipping_method_id')->nullable()->after('coupon_id')->constrained('shipping_methods')->nullOnDelete();
            $table->json('billing_address')->nullable()->after('shipping_address');
            $table->string('payment_method', 80)->default('manual')->after('billing_address');
            $table->string('payment_status', 40)->default('unpaid')->after('payment_method')->index();
            $table->text('customer_note')->nullable()->after('payment_status');
            $table->text('admin_note')->nullable()->after('customer_note');
            $table->string('tracking_code', 120)->nullable()->after('admin_note');
            $table->timestamp('shipped_at')->nullable()->after('paid_at');
            $table->timestamp('completed_at')->nullable()->after('shipped_at');
            $table->timestamp('cancelled_at')->nullable()->after('completed_at');
        });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->string('sku', 100)->nullable()->after('variant_name');
        });

        Schema::create('coupon_usages', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('coupon_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('order_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedBigInteger('discount_amount');
            $table->timestamps();
            $table->unique(['coupon_id', 'order_id']);
        });

        Schema::create('payment_transactions', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('order_id')->constrained()->cascadeOnDelete();
            $table->string('gateway', 80);
            $table->string('status', 40)->default('pending')->index();
            $table->unsignedBigInteger('amount');
            $table->string('authority')->nullable()->index();
            $table->string('reference_id')->nullable()->index();
            $table->json('request_payload')->nullable();
            $table->json('response_payload')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
        });

        Schema::create('product_reviews', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('product_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('author_name', 150);
            $table->string('author_email')->nullable();
            $table->unsignedTinyInteger('rating');
            $table->string('title', 180)->nullable();
            $table->text('body');
            $table->string('status', 30)->default('pending')->index();
            $table->boolean('is_verified_purchase')->default(false);
            $table->json('pros')->nullable();
            $table->json('cons')->nullable();
            $table->timestamps();
        });

        Schema::create('wishlists', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('product_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('wishlists');
        Schema::dropIfExists('product_reviews');
        Schema::dropIfExists('payment_transactions');
        Schema::dropIfExists('coupon_usages');
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('sku'));
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('coupon_id');
            $table->dropConstrainedForeignId('shipping_method_id');
            $table->dropColumn(['customer_name','email','mobile','billing_address','payment_method','payment_status','customer_note','admin_note','tracking_code','shipped_at','completed_at','cancelled_at']);
        });
        Schema::dropIfExists('shipping_methods');
        Schema::dropIfExists('coupons');
        Schema::dropIfExists('customer_addresses');
        Schema::table('sellers', fn (Blueprint $table) => $table->dropColumn(['email','mobile','logo_path','description','address']));
        Schema::table('brands', fn (Blueprint $table) => $table->dropColumn(['meta_title','meta_description']));
        Schema::table('product_categories', fn (Blueprint $table) => $table->dropColumn(['image_path','meta_title','meta_description']));
        Schema::table('products', fn (Blueprint $table) => $table->dropColumn(['product_type','thumbnail_path','gallery','dimensions','purchase_note','is_featured','allow_reviews','is_virtual','is_downloadable','download_files']));
    }
};
