<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cms_contents', function (Blueprint $table): void {
            $table->foreign('featured_media_id', 'fk_cms_contents_featured_media')->references('id')->on('cms_media')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('cms_contents', function (Blueprint $table): void {
            $table->dropForeign('fk_cms_contents_featured_media');
        });
    }
};
