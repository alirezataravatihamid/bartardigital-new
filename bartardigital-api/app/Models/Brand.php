<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;

final class Brand extends Model
{
    use HasUlids;

    protected $fillable = [
        'name', 'slug', 'logo_path', 'description', 'meta_title', 'meta_description',
        'seo_content', 'seo_faq', 'is_active',
    ];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'seo_faq' => 'array'];
    }

    public function products(): HasMany { return $this->hasMany(Product::class); }
    public function seo(): MorphOne { return $this->morphOne(SeoMeta::class, 'seoable'); }
}
