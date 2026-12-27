<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seo_meta', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->ulidMorphs('seoable');
            $table->string('meta_title', 70)->nullable();
            $table->string('meta_description', 200)->nullable();
            $table->string('canonical_url')->nullable();
            $table->boolean('robots_index')->default(true);
            $table->boolean('robots_follow')->default(true);
            $table->boolean('robots_noarchive')->default(false);
            $table->boolean('robots_nosnippet')->default(false);
            $table->boolean('robots_noimageindex')->default(false);
            $table->string('focus_keyphrase')->nullable();
            $table->json('keyphrase_synonyms')->nullable();
            $table->boolean('is_cornerstone')->default(false);
            $table->string('og_title')->nullable();
            $table->string('og_description', 220)->nullable();
            $table->string('og_image')->nullable();
            $table->string('twitter_card', 30)->default('summary_large_image');
            $table->string('twitter_title')->nullable();
            $table->string('twitter_description', 220)->nullable();
            $table->string('twitter_image')->nullable();
            $table->string('schema_type', 80)->nullable();
            $table->json('schema_json')->nullable();
            $table->string('breadcrumb_title')->nullable();
            $table->decimal('sitemap_priority', 2, 1)->default(0.5);
            $table->string('sitemap_changefreq', 20)->default('weekly');
            $table->boolean('exclude_from_sitemap')->default(false);
            $table->timestamps();
            $table->unique(['seoable_type', 'seoable_id'], 'uq_seoable');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seo_meta');
    }
};
