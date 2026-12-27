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
        if (Schema::hasTable('warranties') && ! Schema::hasColumn('warranties', 'min_amount')) {
            Schema::table('warranties', function (Blueprint $table): void {
                $table->unsignedBigInteger('min_amount')->nullable()->after('amount');
            });
        }

        if (Schema::hasTable('order_items') && ! Schema::hasColumn('order_items', 'cost_unit_price')) {
            Schema::table('order_items', function (Blueprint $table): void {
                $table->unsignedBigInteger('cost_unit_price')->nullable()->after('unit_price');
            });
        }

        Schema::table('products', function (Blueprint $table): void {
            if (! Schema::hasColumn('products', 'pricing_reference')) $table->string('pricing_reference', 120)->nullable()->after('sku')->index();
            if (! Schema::hasColumn('products', 'auto_pricing_enabled')) $table->boolean('auto_pricing_enabled')->default(false)->after('pricing_reference')->index();
            if (! Schema::hasColumn('products', 'buy_price')) $table->unsignedBigInteger('buy_price')->nullable()->after('auto_pricing_enabled');
            if (! Schema::hasColumn('products', 'min_profit')) $table->unsignedBigInteger('min_profit')->nullable()->after('buy_price');
            if (! Schema::hasColumn('products', 'price_source')) $table->string('price_source', 120)->nullable()->after('min_profit');
            if (! Schema::hasColumn('products', 'pricing_updated_at')) $table->timestamp('pricing_updated_at')->nullable()->after('price_source')->index();
        });

        if (! Schema::hasTable('auto_pricing_rules')) {
            Schema::create('auto_pricing_rules', function (Blueprint $table): void {
                $table->ulid('id')->primary();
                $table->foreignUlid('category_id')->nullable()->constrained('product_categories')->nullOnDelete();
                $table->string('name', 160);
                $table->string('category_key', 60)->default('mobile')->index();
                $table->json('buy_sources')->nullable();
                $table->json('sell_sources')->nullable();
                $table->decimal('competition_percentage', 7, 3)->default(0.25);
                $table->decimal('profit_multiplier', 7, 2)->default(100);
                $table->json('profit_ranges')->nullable();
                $table->unsignedInteger('stock_quantity')->default(1);
                $table->unsignedInteger('interval_minutes')->default(30);
                $table->boolean('disable_when_unpriced')->default(true);
                $table->boolean('is_active')->default(true)->index();
                $table->timestamp('last_run_at')->nullable();
                $table->timestamp('next_run_at')->nullable()->index();
                $table->json('metadata')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('inventory_movements')) {
            Schema::create('inventory_movements', function (Blueprint $table): void {
                $table->ulid('id')->primary();
                $table->foreignUlid('offer_id')->constrained('seller_offers')->cascadeOnDelete();
                $table->foreignUlid('warehouse_id')->constrained('warehouses')->cascadeOnDelete();
                $table->foreignUlid('actor_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('type', 40)->index();
                $table->integer('quantity_delta');
                $table->unsignedInteger('quantity_after');
                $table->string('reason', 220)->nullable();
                $table->string('reference', 160)->nullable()->index();
                $table->json('metadata')->nullable();
                $table->timestamps();
                $table->index(['warehouse_id', 'created_at']);
                $table->index(['offer_id', 'created_at']);
            });
        }

        if (! Schema::hasTable('database_backups')) {
            Schema::create('database_backups', function (Blueprint $table): void {
                $table->ulid('id')->primary();
                $table->string('name', 190);
                $table->string('disk', 40)->default('local');
                $table->string('path', 500)->nullable();
                $table->unsignedBigInteger('size_bytes')->default(0);
                $table->string('status', 30)->default('pending')->index();
                $table->string('checksum', 128)->nullable();
                $table->text('error_message')->nullable();
                $table->timestamp('started_at')->nullable();
                $table->timestamp('completed_at')->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('marketing_contacts')) {
            Schema::create('marketing_contacts', function (Blueprint $table): void {
                $table->ulid('id')->primary();
                $table->string('email', 190)->unique();
                $table->string('first_name', 120)->nullable();
                $table->string('last_name', 120)->nullable();
                $table->string('source', 50)->default('site')->index();
                $table->string('status', 30)->default('pending')->index();
                $table->timestamp('last_synced_at')->nullable();
                $table->text('last_error')->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();
            });
        }

        foreach ($this->settings() as [$group, $key, $value, $public]) {
            Setting::query()->firstOrCreate(['key' => $key], ['group' => $group, 'value' => $value, 'is_public' => $public]);
        }
    }

    public function down(): void
    {
        // Production-safe migration: operational data and new product fields are intentionally retained.
    }

    /** @return list<array{string,string,mixed,bool}> */
    private function settings(): array
    {
        return [
            ['performance', 'performance.redis_enabled', true, false],
            ['performance', 'performance.catalog_cache_seconds', 120, false],
            ['backup', 'backup.enabled', true, false],
            ['backup', 'backup.interval_hours', 12, false],
            ['backup', 'backup.retention_count', 14, false],
            ['backup', 'backup.compress', true, false],
            ['pricing', 'pricing.dalga_base_url', 'https://dalga.bartardigital.com/api/mobiles/', false],
            ['pricing', 'pricing.dalga_status_url', 'https://dalga.bartardigital.com/api/check-dalga-status/', false],
            ['pricing', 'pricing.dalga_token', '', false],
            ['pricing', 'pricing.batch_limit', 50, false],
            ['marketing', 'marketing.brevo_enabled', false, false],
            ['marketing', 'marketing.brevo_api_key', '', false],
            ['marketing', 'marketing.brevo_list_ids', [], false],
            ['marketing', 'marketing.auto_sync', true, false],
        ];
    }
};
