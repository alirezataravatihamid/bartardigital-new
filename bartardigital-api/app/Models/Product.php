<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;
use Illuminate\Database\Eloquent\SoftDeletes;

final class Product extends Model
{
    use HasUlids, SoftDeletes;

    protected $fillable = [
        'category_id', 'brand_id', 'name', 'slug', 'sku', 'pricing_reference', 'auto_pricing_enabled', 'buy_price', 'min_profit', 'price_source', 'pricing_updated_at', 'product_type', 'short_description', 'description',
        'thumbnail_path', 'gallery', 'specifications', 'attributes', 'dimensions', 'purchase_note', 'expert_review', 'highlights', 'faq', 'custom_tabs', 'video_urls', 'review_summary', 'badge_text', 'authenticity', 'return_policy',
        'catalog_visibility', 'catalog_order', 'commerce_options', 'shipping_options', 'tax_options',
        'linked_products', 'search_keywords', 'sale_starts_at', 'sale_ends_at', 'sale_countdown_enabled', 'status', 'is_featured',
        'allow_reviews', 'is_virtual', 'is_downloadable', 'download_files', 'published_at',
    ];

    protected function casts(): array
    {
        return [
            'gallery' => 'array', 'specifications' => 'array', 'attributes' => 'array', 'dimensions' => 'array', 'highlights' => 'array', 'faq' => 'array', 'custom_tabs' => 'array', 'video_urls' => 'array', 'review_summary' => 'array',
            'commerce_options' => 'array', 'shipping_options' => 'array', 'tax_options' => 'array',
            'linked_products' => 'array', 'search_keywords' => 'array', 'download_files' => 'array',
            'is_featured' => 'boolean', 'allow_reviews' => 'boolean', 'is_virtual' => 'boolean',
            'is_downloadable' => 'boolean', 'auto_pricing_enabled' => 'boolean', 'pricing_updated_at' => 'datetime', 'sale_starts_at' => 'datetime', 'sale_ends_at' => 'datetime', 'sale_countdown_enabled' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo { return $this->belongsTo(ProductCategory::class, 'category_id'); }
    public function brand(): BelongsTo { return $this->belongsTo(Brand::class); }
    public function variants(): HasMany { return $this->hasMany(ProductVariant::class); }
    public function reviews(): HasMany { return $this->hasMany(ProductReview::class); }
    public function questions(): HasMany { return $this->hasMany(ProductQuestion::class); }
    public function priceHistory(): HasMany { return $this->hasMany(ProductPriceHistory::class)->latest('captured_at'); }
    public function warranties(): BelongsToMany { return $this->belongsToMany(Warranty::class)->withPivot(['pricing_type','amount','max_amount','is_default','position'])->withTimestamps()->orderBy('product_warranty.position'); }
    public function seo(): MorphOne { return $this->morphOne(SeoMeta::class, 'seoable'); }
    public function wishlistedBy(): BelongsToMany { return $this->belongsToMany(User::class, 'wishlists')->withTimestamps(); }
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published')->where(
            fn ($nested) => $nested->whereNull('published_at')->orWhere('published_at', '<=', now()),
        );
    }
}
