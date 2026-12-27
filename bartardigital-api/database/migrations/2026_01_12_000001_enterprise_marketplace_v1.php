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
            if (! Schema::hasColumn('products', 'sale_countdown_enabled')) {
                $table->boolean('sale_countdown_enabled')->default(false)->after('sale_ends_at')->index();
            }
        });

        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasColumn('users', 'avatar_path')) $table->string('avatar_path')->nullable()->after('mobile');
        });

        Schema::table('roles', function (Blueprint $table): void {
            if (! Schema::hasColumn('roles', 'avatar_path')) $table->string('avatar_path')->nullable()->after('description');
            if (! Schema::hasColumn('roles', 'color')) $table->string('color', 20)->default('#4377bf')->after('avatar_path');
        });

        Schema::create('warranties', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('name', 180);
            $table->string('code', 80)->unique();
            $table->string('provider_name', 180)->nullable();
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('duration_months')->nullable();
            $table->enum('pricing_type', ['fixed', 'percent'])->default('fixed');
            $table->unsignedBigInteger('amount')->default(0);
            $table->unsignedBigInteger('max_amount')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('product_warranty', function (Blueprint $table): void {
            $table->foreignUlid('product_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('warranty_id')->constrained()->cascadeOnDelete();
            $table->enum('pricing_type', ['fixed', 'percent'])->nullable();
            $table->unsignedBigInteger('amount')->nullable();
            $table->unsignedBigInteger('max_amount')->nullable();
            $table->boolean('is_default')->default(false);
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
            $table->primary(['product_id', 'warranty_id']);
        });

        Schema::create('wallet_accounts', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->bigInteger('balance')->default(0);
            $table->bigInteger('blocked_balance')->default(0);
            $table->enum('status', ['active', 'locked'])->default('active')->index();
            $table->timestamps();
        });

        Schema::create('wallet_transactions', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('wallet_account_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->enum('direction', ['credit', 'debit']);
            $table->string('type', 50)->index();
            $table->unsignedBigInteger('amount');
            $table->bigInteger('balance_after');
            $table->string('reference', 120)->nullable()->index();
            $table->nullableMorphs('source');
            $table->string('description', 500)->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
        });

        Schema::create('shipping_zones', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('name', 160);
            $table->json('provinces')->nullable();
            $table->json('cities')->nullable();
            $table->json('postal_prefixes')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('shipping_method_zone', function (Blueprint $table): void {
            $table->foreignUlid('shipping_method_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('shipping_zone_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('cost')->nullable();
            $table->unsignedBigInteger('free_above')->nullable();
            $table->unsignedSmallInteger('estimated_days_min')->nullable();
            $table->unsignedSmallInteger('estimated_days_max')->nullable();
            $table->boolean('same_day')->default(false);
            $table->time('cutoff_time')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->primary(['shipping_method_id', 'shipping_zone_id']);
        });

        Schema::create('delivery_slots', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('shipping_method_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('shipping_zone_id')->nullable()->constrained('shipping_zones')->nullOnDelete();
            $table->string('label', 160);
            $table->json('weekdays')->nullable();
            $table->time('starts_at');
            $table->time('ends_at');
            $table->unsignedInteger('capacity')->nullable();
            $table->unsignedBigInteger('extra_cost')->default(0);
            $table->unsignedInteger('lead_time_minutes')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::table('cart_items', function (Blueprint $table): void {
            if (! Schema::hasColumn('cart_items', 'warranty_id')) {
                $table->foreignUlid('warranty_id')->nullable()->after('offer_id')->constrained('warranties')->nullOnDelete();
                $table->unsignedBigInteger('warranty_price')->default(0)->after('unit_price');
            }
        });

        Schema::table('orders', function (Blueprint $table): void {
            if (! Schema::hasColumn('orders', 'delivery_slot_id')) {
                $table->foreignUlid('delivery_slot_id')->nullable()->after('shipping_method_id')->constrained('delivery_slots')->nullOnDelete();
                $table->date('delivery_date')->nullable()->after('delivery_slot_id');
                $table->string('delivery_window_label', 160)->nullable()->after('delivery_date');
                $table->unsignedBigInteger('wallet_total')->default(0)->after('shipping_total');
            }
        });

        Schema::table('order_items', function (Blueprint $table): void {
            if (! Schema::hasColumn('order_items', 'warranty_id')) {
                $table->foreignUlid('warranty_id')->nullable()->after('offer_id')->constrained('warranties')->nullOnDelete();
                $table->string('warranty_name', 180)->nullable()->after('warranty_id');
                $table->unsignedBigInteger('warranty_price')->default(0)->after('unit_price');
            }
        });
    }

    public function down(): void
    {
        if (Schema::hasColumn('order_items', 'warranty_id')) {
            Schema::table('order_items', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('warranty_id');
                $table->dropColumn(['warranty_name', 'warranty_price']);
            });
        }
        if (Schema::hasColumn('orders', 'delivery_slot_id')) {
            Schema::table('orders', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('delivery_slot_id');
                $table->dropColumn(['delivery_date', 'delivery_window_label', 'wallet_total']);
            });
        }
        if (Schema::hasColumn('cart_items', 'warranty_id')) {
            Schema::table('cart_items', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('warranty_id');
                $table->dropColumn('warranty_price');
            });
        }
        Schema::dropIfExists('delivery_slots');
        Schema::dropIfExists('shipping_method_zone');
        Schema::dropIfExists('shipping_zones');
        Schema::dropIfExists('wallet_transactions');
        Schema::dropIfExists('wallet_accounts');
        Schema::dropIfExists('product_warranty');
        Schema::dropIfExists('warranties');
        if (Schema::hasColumn('roles', 'avatar_path') || Schema::hasColumn('roles', 'color')) {
            Schema::table('roles', fn (Blueprint $table) => $table->dropColumn(array_values(array_filter(['avatar_path', 'color'], fn ($column) => Schema::hasColumn('roles', $column)))));
        }
        if (Schema::hasColumn('users', 'avatar_path')) Schema::table('users', fn (Blueprint $table) => $table->dropColumn('avatar_path'));
        if (Schema::hasColumn('products', 'sale_countdown_enabled')) Schema::table('products', fn (Blueprint $table) => $table->dropColumn('sale_countdown_enabled'));
    }
};
