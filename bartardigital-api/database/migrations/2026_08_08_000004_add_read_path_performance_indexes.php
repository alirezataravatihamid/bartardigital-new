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
            $table->index(['status', 'published_at'], 'idx_products_public_feed');
            $table->index(['status', 'is_featured', 'published_at'], 'idx_products_featured_feed');
            $table->index(['status', 'sale_ends_at', 'sale_starts_at'], 'idx_products_sale_window');
        });

        Schema::table('seller_offers', function (Blueprint $table): void {
            $table->index(['variant_id', 'status', 'price'], 'idx_offers_variant_active_price');
        });

        Schema::table('product_reviews', function (Blueprint $table): void {
            $table->index(['product_id', 'status', 'rating'], 'idx_product_reviews_summary');
        });

        Schema::table('cms_contents', function (Blueprint $table): void {
            $table->index(['status', 'visibility', 'published_at'], 'idx_cms_public_feed');
        });

        Schema::table('cms_content_views', function (Blueprint $table): void {
            $table->index(['content_id', 'viewed_at'], 'idx_cms_views_content_date');
        });

        Schema::table('cms_content_likes', function (Blueprint $table): void {
            $table->index(['content_id', 'liked_at'], 'idx_cms_likes_content_date');
        });
    }

    public function down(): void
    {
        Schema::table('cms_content_likes', fn (Blueprint $table) => $table->dropIndex('idx_cms_likes_content_date'));
        Schema::table('cms_content_views', fn (Blueprint $table) => $table->dropIndex('idx_cms_views_content_date'));
        Schema::table('cms_contents', fn (Blueprint $table) => $table->dropIndex('idx_cms_public_feed'));
        Schema::table('product_reviews', fn (Blueprint $table) => $table->dropIndex('idx_product_reviews_summary'));
        Schema::table('seller_offers', fn (Blueprint $table) => $table->dropIndex('idx_offers_variant_active_price'));
        Schema::table('products', function (Blueprint $table): void {
            $table->dropIndex('idx_products_public_feed');
            $table->dropIndex('idx_products_featured_feed');
            $table->dropIndex('idx_products_sale_window');
        });
    }
};
