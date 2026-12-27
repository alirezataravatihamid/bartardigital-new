<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('coupons', function (Blueprint $table): void {
            $table->string('scope', 30)->default('cart')->after('type')->index();
            $table->string('application_mode', 30)->default('code')->after('scope')->index();
            $table->string('public_label', 220)->nullable()->after('name');
            $table->unsignedInteger('priority')->default(100)->after('application_mode')->index();
            $table->boolean('is_stackable')->default(false)->after('priority');
            $table->boolean('show_in_storefront')->default(false)->after('is_stackable')->index();
            $table->unsignedBigInteger('maximum_amount')->nullable()->after('minimum_amount');
            $table->unsignedInteger('minimum_items')->default(0)->after('maximum_amount');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->json('discount_breakdown')->nullable()->after('discount_total');
        });

        Schema::create('customer_groups', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('name', 160);
            $table->string('slug', 180)->unique();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('customer_group_user', function (Blueprint $table): void {
            $table->foreignUlid('customer_group_id')->constrained('customer_groups')->cascadeOnDelete();
            $table->foreignUlid('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
            $table->primary(['customer_group_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_group_user');
        Schema::dropIfExists('customer_groups');

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn('discount_breakdown');
        });

        Schema::table('coupons', function (Blueprint $table): void {
            $table->dropIndex(['scope']);
            $table->dropIndex(['application_mode']);
            $table->dropIndex(['priority']);
            $table->dropIndex(['show_in_storefront']);
            $table->dropColumn(['scope', 'application_mode', 'public_label', 'priority', 'is_stackable', 'show_in_storefront', 'maximum_amount', 'minimum_items']);
        });
    }
};
