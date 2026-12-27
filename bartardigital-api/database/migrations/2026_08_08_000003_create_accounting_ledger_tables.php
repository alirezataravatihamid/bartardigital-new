<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('accounting_accounts', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('code', 32)->unique();
            $table->string('name', 160);
            $table->string('type', 24)->index();
            $table->string('normal_balance', 8)->default('debit');
            $table->foreignUlid('parent_id')->nullable()->constrained('accounting_accounts')->nullOnDelete();
            $table->string('system_key', 64)->nullable()->unique();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('accounting_journal_entries', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->string('entry_no', 48)->unique();
            $table->date('entry_date')->index();
            $table->string('description', 500);
            $table->string('reference', 120)->nullable()->index();
            $table->string('source_type', 64)->nullable();
            $table->string('source_id', 64)->nullable();
            $table->string('status', 16)->default('posted')->index();
            $table->foreignUlid('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('posted_at')->nullable();
            $table->timestamps();
            $table->unique(['source_type', 'source_id'], 'accounting_source_unique');
        });

        Schema::create('accounting_journal_lines', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('journal_entry_id')->constrained('accounting_journal_entries')->cascadeOnDelete();
            $table->foreignUlid('account_id')->constrained('accounting_accounts')->restrictOnDelete();
            $table->string('description', 500)->nullable();
            $table->unsignedBigInteger('debit')->default(0);
            $table->unsignedBigInteger('credit')->default(0);
            $table->string('party_type', 48)->nullable();
            $table->string('party_id', 64)->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->index(['account_id', 'journal_entry_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('accounting_journal_lines');
        Schema::dropIfExists('accounting_journal_entries');
        Schema::dropIfExists('accounting_accounts');
    }
};
