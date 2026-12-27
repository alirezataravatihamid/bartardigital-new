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
            if (! Schema::hasColumn('products', 'expert_review')) $table->longText('expert_review')->nullable()->after('description');
            if (! Schema::hasColumn('products', 'highlights')) $table->json('highlights')->nullable()->after('expert_review');
            if (! Schema::hasColumn('products', 'faq')) $table->json('faq')->nullable()->after('highlights');
            if (! Schema::hasColumn('products', 'custom_tabs')) $table->json('custom_tabs')->nullable()->after('faq');
            if (! Schema::hasColumn('products', 'video_urls')) $table->json('video_urls')->nullable()->after('custom_tabs');
            if (! Schema::hasColumn('products', 'review_summary')) $table->json('review_summary')->nullable()->after('video_urls');
            if (! Schema::hasColumn('products', 'authenticity')) $table->string('authenticity', 40)->default('original')->after('badge_text');
            if (! Schema::hasColumn('products', 'return_policy')) $table->string('return_policy', 255)->nullable()->after('authenticity');
        });

        Schema::table('seller_offers', function (Blueprint $table): void {
            if (! Schema::hasColumn('seller_offers', 'lead_time_days')) $table->unsignedSmallInteger('lead_time_days')->default(0)->after('warranty');
        });

        Schema::create('product_price_histories', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('product_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->foreignUlid('offer_id')->nullable()->constrained('seller_offers')->nullOnDelete();
            $table->unsignedBigInteger('price');
            $table->unsignedBigInteger('compare_at_price')->nullable();
            $table->unsignedInteger('stock')->default(0);
            $table->timestamp('captured_at')->index();
            $table->timestamps();
            $table->index(['product_id', 'captured_at']);
        });

        Schema::create('product_questions', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('product_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('author_name', 160);
            $table->string('author_email', 190)->nullable();
            $table->text('body');
            $table->string('status', 30)->default('pending')->index();
            $table->boolean('is_answered')->default(false)->index();
            $table->timestamps();
            $table->index(['product_id', 'created_at']);
        });

        Schema::create('product_answers', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('question_id')->constrained('product_questions')->cascadeOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUlid('seller_id')->nullable()->constrained()->nullOnDelete();
            $table->string('author_name', 160);
            $table->text('body');
            $table->string('status', 30)->default('approved')->index();
            $table->boolean('is_official')->default(false);
            $table->timestamps();
        });

        Schema::create('price_alerts', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('product_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('mobile', 30)->nullable();
            $table->string('email', 190)->nullable();
            $table->unsignedBigInteger('target_price')->nullable();
            $table->boolean('notify_on_available')->default(true);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamp('last_notified_at')->nullable();
            $table->timestamps();
            $table->index(['product_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('price_alerts');
        Schema::dropIfExists('product_answers');
        Schema::dropIfExists('product_questions');
        Schema::dropIfExists('product_price_histories');

        if (Schema::hasColumn('seller_offers', 'lead_time_days')) {
            Schema::table('seller_offers', fn (Blueprint $table) => $table->dropColumn('lead_time_days'));
        }

        $productColumns = [
            'expert_review', 'highlights', 'faq', 'custom_tabs', 'video_urls', 'review_summary',
            'authenticity', 'return_policy',
        ];
        $existingProductColumns = array_values(array_filter(
            $productColumns,
            fn (string $column): bool => Schema::hasColumn('products', $column),
        ));
        if ($existingProductColumns !== []) {
            Schema::table('products', fn (Blueprint $table) => $table->dropColumn($existingProductColumns));
        }
    }
};
