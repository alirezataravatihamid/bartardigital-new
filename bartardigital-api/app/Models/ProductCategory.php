<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;

final class ProductCategory extends Model
{
    use HasUlids;

    protected $fillable = [
        'parent_id', 'name', 'slug', 'description', 'image_path', 'meta_title', 'meta_description',
        'seo_content_top', 'seo_content_bottom', 'seo_faq', 'filter_schema', 'landing_layout',
        'position', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'seo_faq' => 'array',
            'filter_schema' => 'array',
            'landing_layout' => 'array',
        ];
    }

    public function parent(): BelongsTo { return $this->belongsTo(self::class, 'parent_id'); }
    public function children(): HasMany { return $this->hasMany(self::class, 'parent_id')->orderBy('position'); }
    public function products(): HasMany { return $this->hasMany(Product::class, 'category_id'); }
    public function seo(): MorphOne { return $this->morphOne(SeoMeta::class, 'seoable'); }
}
