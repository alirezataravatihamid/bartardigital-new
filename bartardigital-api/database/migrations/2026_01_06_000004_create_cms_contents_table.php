<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_contents', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignUlid('content_type_id')->constrained('cms_content_types')->restrictOnDelete();
            $table->foreignUlid('author_id')->constrained('users')->restrictOnDelete();
            $table->foreignUlid('parent_id')->nullable()->constrained('cms_contents')->nullOnDelete();
            $table->foreignUlid('workflow_state_id')->nullable()->constrained('cms_workflow_states')->nullOnDelete();
            $table->foreignUlid('featured_media_id')->nullable();
            $table->string('title', 300);
            $table->string('slug', 320);
            $table->text('excerpt')->nullable();
            $table->longText('content')->nullable();
            $table->json('blocks')->nullable();
            $table->string('status', 30)->default('draft')->index();
            $table->string('visibility', 30)->default('public');
            $table->string('password')->nullable();
            $table->string('comment_status', 20)->default('open');
            $table->string('template', 100)->nullable();
            $table->unsignedInteger('menu_order')->default(0);
            $table->boolean('is_sticky')->default(false)->index();
            $table->boolean('allow_indexing')->default(true);
            $table->unsignedInteger('lock_version')->default(1);
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamp('scheduled_for')->nullable()->index();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['content_type_id', 'slug'], 'uq_content_type_slug');
            if (Schema::getConnection()->getDriverName() !== 'sqlite') {
                $table->fullText(['title', 'excerpt', 'content'], 'ft_cms_content_search');
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_contents');
    }
};
