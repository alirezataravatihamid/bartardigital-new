<?php

declare(strict_types=1);

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('product_categories', function (Blueprint $table): void {
            if (! Schema::hasColumn('product_categories', 'image_path')) $table->string('image_path')->nullable()->after('description');
            if (! Schema::hasColumn('product_categories', 'meta_title')) $table->string('meta_title', 70)->nullable()->after('image_path');
            if (! Schema::hasColumn('product_categories', 'meta_description')) $table->string('meta_description', 200)->nullable()->after('meta_title');
            if (! Schema::hasColumn('product_categories', 'seo_content_top')) $table->longText('seo_content_top')->nullable()->after('meta_description');
            if (! Schema::hasColumn('product_categories', 'seo_content_bottom')) $table->longText('seo_content_bottom')->nullable()->after('seo_content_top');
            if (! Schema::hasColumn('product_categories', 'seo_faq')) $table->json('seo_faq')->nullable()->after('seo_content_bottom');
            if (! Schema::hasColumn('product_categories', 'filter_schema')) $table->json('filter_schema')->nullable()->after('seo_faq');
            if (! Schema::hasColumn('product_categories', 'landing_layout')) $table->json('landing_layout')->nullable()->after('filter_schema');
        });

        Schema::table('brands', function (Blueprint $table): void {
            if (! Schema::hasColumn('brands', 'meta_title')) $table->string('meta_title', 70)->nullable()->after('description');
            if (! Schema::hasColumn('brands', 'meta_description')) $table->string('meta_description', 200)->nullable()->after('meta_title');
            if (! Schema::hasColumn('brands', 'seo_content')) $table->longText('seo_content')->nullable()->after('meta_description');
            if (! Schema::hasColumn('brands', 'seo_faq')) $table->json('seo_faq')->nullable()->after('seo_content');
        });

        Schema::table('products', function (Blueprint $table): void {
            if (! Schema::hasColumn('products', 'badge_text')) $table->string('badge_text', 80)->nullable()->after('purchase_note');
            if (! Schema::hasColumn('products', 'catalog_visibility')) $table->string('catalog_visibility', 30)->default('visible')->after('badge_text');
            if (! Schema::hasColumn('products', 'catalog_order')) $table->unsignedInteger('catalog_order')->default(0)->after('catalog_visibility');
            if (! Schema::hasColumn('products', 'attributes')) $table->json('attributes')->nullable()->after('specifications');
            if (! Schema::hasColumn('products', 'commerce_options')) $table->json('commerce_options')->nullable()->after('attributes');
            if (! Schema::hasColumn('products', 'shipping_options')) $table->json('shipping_options')->nullable()->after('commerce_options');
            if (! Schema::hasColumn('products', 'tax_options')) $table->json('tax_options')->nullable()->after('shipping_options');
            if (! Schema::hasColumn('products', 'linked_products')) $table->json('linked_products')->nullable()->after('tax_options');
            if (! Schema::hasColumn('products', 'search_keywords')) $table->json('search_keywords')->nullable()->after('linked_products');
            if (! Schema::hasColumn('products', 'sale_starts_at')) $table->timestamp('sale_starts_at')->nullable()->after('search_keywords');
            if (! Schema::hasColumn('products', 'sale_ends_at')) $table->timestamp('sale_ends_at')->nullable()->after('sale_starts_at');
        });

        foreach ($this->settings() as [$group, $key, $value, $public]) {
            Setting::query()->updateOrCreate(
                ['key' => $key],
                ['group' => $group, 'value' => $value, 'is_public' => $public],
            );
        }
    }

    public function down(): void
    {
        // Enterprise fields are intentionally retained to avoid destructive rollback on production data.
    }

    /** @return list<array{string,string,mixed,bool}> */
    private function settings(): array
    {
        return [
            ['theme', 'theme.colors.primary', '#4377bf', true],
            ['theme', 'theme.colors.primary_hover', '#386385', true],
            ['theme', 'theme.colors.secondary', '#f99b1c', true],
            ['theme', 'theme.colors.success', '#28a745', true],
            ['theme', 'theme.colors.danger', '#ed1c24', true],
            ['theme', 'theme.colors.warning', '#f99b1c', true],
            ['theme', 'theme.colors.info', '#00aae7', true],
            ['theme', 'theme.colors.charcoal', '#363a3c', true],
            ['theme', 'theme.colors.text', '#363a3c', true],
            ['theme', 'theme.colors.muted', '#777777', true],
            ['theme', 'theme.colors.background', '#f4f5f7', true],
            ['theme', 'theme.colors.surface', '#ffffff', true],
            ['theme', 'theme.colors.border', '#e6e8ec', true],
            ['theme', 'theme.colors.header', '#ffffff', true],
            ['theme', 'theme.colors.footer', '#363a3c', true],
            ['theme', 'theme.colors.special_sale', '#ed1c24', true],
            ['theme', 'theme.radius.card', 15, true],
            ['theme', 'theme.radius.button', 8, true],
            ['theme', 'theme.radius.input', 8, true],
            ['theme', 'theme.shadow.card', '0 4px 18px rgba(0,0,0,.08)', true],
            ['theme', 'theme.layout.container', 1240, true],
            ['theme', 'theme.layout.sidebar', 286, true],
            ['theme', 'theme.typography.font_family', 'Tahoma, Segoe UI, Arial, sans-serif', true],
            ['theme', 'theme.typography.base_size', 14, true],
            ['theme', 'theme.loading.skeleton', true, true],
            ['theme', 'theme.loading.route_bar', true, true],
            ['theme', 'theme.home.hot_products_title', 'محصولات داغ', true],
            ['theme', 'theme.home.special_title', 'پیشنهادهای ویژه', true],
            ['theme', 'theme.home.show_blog', true, true],
            ['ai', 'ai.enabled', false, false],
            ['ai', 'ai.provider', 'ollama', false],
            ['ai', 'ai.ollama_url', 'http://127.0.0.1:11434', false],
            ['ai', 'ai.model', 'qwen3:4b', false],
            ['ai', 'ai.timeout', 90, false],
            ['seo', 'seo.site_name', 'برتر دیجیتال', true],
            ['seo', 'seo.title_separator', '|', true],
            ['seo', 'seo.default_robots', 'index,follow', true],
            ['seo', 'seo.enable_schema', true, true],
            ['seo', 'seo.enable_open_graph', true, true],
            ['seo', 'seo.enable_breadcrumbs', true, true],
        ];
    }
};
