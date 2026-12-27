<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Services\Catalog\BulkProductSnapshot;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isAdminRequest = $request->is('api/v1/admin/*');
        $offers = $this->relationLoaded('variants')
            ? $this->variants->flatMap(fn ($variant) => $variant->relationLoaded('offers') ? $variant->offers : [])
            : collect();
        $activeOffers = $offers->filter(fn ($offer) => ($offer->status ?? 'active') === 'active');
        $inventory = $activeOffers->flatMap(fn ($offer) => $offer->relationLoaded('inventories') ? $offer->inventories : []);
        $approved = $this->relationLoaded('reviews') ? $this->reviews->where('status', 'approved') : collect();
        $approvedCount = $this->relationLoaded('reviews') ? $approved->count() : (int) ($this->approved_reviews_count ?? 0);
        $approvedAverage = $this->relationLoaded('reviews')
            ? ($approvedCount ? round((float) $approved->avg('rating'), 1) : 0)
            : round((float) ($this->approved_rating_average ?? 0), 1);
        $bestOffer = $activeOffers->filter(fn ($offer) => $offer->relationLoaded('inventories') ? $offer->inventories->sum(fn ($item) => $item->availableQuantity()) > 0 : true)->sortBy('price')->first()
            ?? $activeOffers->sortBy('price')->first();

        return [
            'id' => $this->id,
            'bulk_revision' => $this->when($isAdminRequest, fn () => app(BulkProductSnapshot::class)->revision($this->resource)),
            'name' => $this->name,
            'slug' => $this->slug,
            'sku' => $this->sku,
            'pricing_reference' => $this->when($isAdminRequest, fn () => $this->pricing_reference),
            'auto_pricing_enabled' => $this->when($isAdminRequest, fn () => (bool) ($this->auto_pricing_enabled ?? false)),
            'buy_price' => $this->when($isAdminRequest, fn () => $this->buy_price !== null ? (int) $this->buy_price : null),
            'min_profit' => $this->when($isAdminRequest, fn () => $this->min_profit !== null ? (int) $this->min_profit : null),
            'price_source' => $this->when($isAdminRequest, fn () => $this->price_source),
            'pricing_updated_at' => $this->when($isAdminRequest, fn () => $this->pricing_updated_at?->toIso8601String()),
            'product_type' => $this->product_type,
            'short_description' => $this->short_description,
            'description' => $this->description,
            'expert_review' => $this->expert_review,
            'highlights' => $this->highlights ?? [],
            'faq' => $this->faq ?? [],
            'custom_tabs' => $this->custom_tabs ?? [],
            'video_urls' => $this->video_urls ?? [],
            'review_summary' => $this->review_summary ?? [],
            'thumbnail_path' => $this->thumbnail_path,
            'gallery' => $this->gallery ?? [],
            'specifications' => $this->specifications ?? [],
            'attributes' => $this->attributes ?? [],
            'dimensions' => $this->dimensions,
            'purchase_note' => $this->purchase_note,
            'badge_text' => $this->badge_text,
            'authenticity' => $this->authenticity,
            'return_policy' => $this->return_policy,
            'catalog_visibility' => $this->catalog_visibility,
            'catalog_order' => $this->catalog_order,
            'commerce_options' => $this->commerce_options ?? [],
            'shipping_options' => $this->shipping_options ?? [],
            'tax_options' => $this->tax_options ?? [],
            'linked_products' => $this->linked_products ?? [],
            'search_keywords' => $this->search_keywords ?? [],
            'sale_starts_at' => $this->sale_starts_at?->toIso8601String(),
            'sale_ends_at' => $this->sale_ends_at?->toIso8601String(),
            'sale_countdown_enabled' => (bool) ($this->sale_countdown_enabled ?? false),
            'status' => $this->status,
            'is_featured' => (bool) $this->is_featured,
            'allow_reviews' => (bool) $this->allow_reviews,
            'is_virtual' => (bool) $this->is_virtual,
            'is_downloadable' => (bool) $this->is_downloadable,
            'download_files' => $this->when($isAdminRequest, $this->download_files),
            'published_at' => $this->published_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'price' => $activeOffers->min('price'),
            'compare_at_price' => $activeOffers->filter(fn ($offer) => $offer->compare_at_price)->min('compare_at_price'),
            'stock' => $inventory->sum(fn ($item) => $item->availableQuantity()),
            'seller_count' => $activeOffers->pluck('seller_id')->filter()->unique()->count(),
            'rating_average' => $approvedAverage,
            'reviews_count' => $approvedCount,
            'questions_count' => $this->relationLoaded('questions') ? $this->questions->count() : null,
            'best_offer' => $bestOffer ? $this->offerArray($bestOffer, (int) $bestOffer->price) : null,
            'warranties' => $this->whenLoaded('warranties', fn () => $this->warranties->filter(fn ($warranty) => $isAdminRequest || $warranty->is_active)->map(function ($warranty) use ($bestOffer) {
                $base = (int) ($bestOffer?->price ?? 0);

                return [
                    'id' => $warranty->id,
                    'name' => $warranty->name,
                    'code' => $warranty->code,
                    'provider_name' => $warranty->provider_name,
                    'description' => $warranty->description,
                    'duration_months' => $warranty->duration_months,
                    'pricing_type' => $warranty->pivot->pricing_type ?: $warranty->pricing_type,
                    'amount' => $warranty->pivot->amount ?? $warranty->amount,
                    'min_amount' => $warranty->min_amount,
                    'max_amount' => $warranty->pivot->max_amount ?? $warranty->max_amount,
                    'price' => $warranty->priceFor($base, $warranty->pivot),
                    'is_default' => (bool) $warranty->pivot->is_default,
                    'position' => (int) $warranty->pivot->position,
                ];
            })->values()),
            'brand' => $this->whenLoaded('brand', fn () => $this->brand ? [
                'id' => $this->brand->id, 'name' => $this->brand->name, 'slug' => $this->brand->slug,
                'logo_path' => $this->brand->logo_path,
            ] : null),
            'category' => $this->whenLoaded('category', fn () => $this->category ? [
                'id' => $this->category->id, 'name' => $this->category->name, 'slug' => $this->category->slug,
                'image_path' => $this->category->image_path,
            ] : null),
            'seo' => $this->whenLoaded('seo', fn () => $this->seo ? [
                'meta_title' => $this->seo->meta_title,
                'meta_description' => $this->seo->meta_description,
                'focus_keyphrase' => $this->seo->focus_keyphrase,
                'keyphrase_synonyms' => $this->seo->keyphrase_synonyms ?? [],
                'canonical_url' => $this->seo->canonical_url,
                'robots_index' => (bool) $this->seo->robots_index,
                'robots_follow' => (bool) $this->seo->robots_follow,
                'robots_noarchive' => (bool) $this->seo->robots_noarchive,
                'robots_nosnippet' => (bool) $this->seo->robots_nosnippet,
                'robots_noimageindex' => (bool) $this->seo->robots_noimageindex,
                'is_cornerstone' => (bool) $this->seo->is_cornerstone,
                'og_title' => $this->seo->og_title,
                'og_description' => $this->seo->og_description,
                'og_image' => $this->seo->og_image,
                'twitter_card' => $this->seo->twitter_card,
                'twitter_title' => $this->seo->twitter_title,
                'twitter_description' => $this->seo->twitter_description,
                'twitter_image' => $this->seo->twitter_image,
                'schema_type' => $this->seo->schema_type,
                'schema_json' => $this->seo->schema_json,
                'breadcrumb_title' => $this->seo->breadcrumb_title,
                'sitemap_priority' => $this->seo->sitemap_priority,
                'sitemap_changefreq' => $this->seo->sitemap_changefreq,
                'exclude_from_sitemap' => (bool) $this->seo->exclude_from_sitemap,
                'title' => $this->seo->meta_title,
                'description' => $this->seo->meta_description,
                'robots' => ($this->seo->robots_index ? 'index' : 'noindex').','.($this->seo->robots_follow ? 'follow' : 'nofollow'),
            ] : null),
            'variants' => $this->whenLoaded('variants', fn () => $this->variants->map(fn ($variant) => [
                'id' => $variant->id,
                'name' => $variant->name,
                'sku' => $variant->sku,
                'attributes' => $variant->attributes,
                'image_path' => $variant->image_path,
                'weight_grams' => $variant->weight_grams,
                'is_active' => $variant->is_active,
                'offers' => $variant->relationLoaded('offers')
                    ? (function () use ($variant, $isAdminRequest) {
                        $rows = $variant->offers->filter(fn ($offer) => $isAdminRequest || ($offer->status ?? 'active') === 'active')->sortBy('price')->values();
                        $bestPrice = (int) ($rows->where('status', 'active')->min('price') ?? $rows->min('price') ?? 0);

                        return $rows->map(fn ($offer) => $this->offerArray($offer, $bestPrice))->values();
                    })()
                    : [],
            ])),
            'questions' => $this->whenLoaded('questions', fn () => $this->questions->map(fn ($question) => [
                'id' => $question->id,
                'author_name' => $question->author_name,
                'body' => $question->body,
                'is_answered' => (bool) $question->is_answered,
                'created_at' => $question->created_at?->toIso8601String(),
                'answers' => $question->relationLoaded('answers') ? $question->answers->map(fn ($answer) => [
                    'id' => $answer->id,
                    'author_name' => $answer->author_name,
                    'body' => $answer->body,
                    'is_official' => (bool) $answer->is_official,
                    'created_at' => $answer->created_at?->toIso8601String(),
                ]) : [],
            ])),
            'price_history' => $this->whenLoaded('priceHistory', fn () => $this->priceHistory->map(fn ($point) => [
                'price' => (int) $point->price,
                'compare_at_price' => $point->compare_at_price ? (int) $point->compare_at_price : null,
                'stock' => (int) $point->stock,
                'captured_at' => $point->captured_at?->toIso8601String(),
            ])),
        ];
    }

    private function offerArray($offer, ?int $bestPrice = null): array
    {
        return [
            'id' => $offer->id,
            'price' => (int) $offer->price,
            'compare_at_price' => $offer->compare_at_price ? (int) $offer->compare_at_price : null,
            'warranty' => $offer->warranty,
            'lead_time_days' => $offer->lead_time_days ?? 0,
            'is_active' => ($offer->status ?? 'active') === 'active',
            'status' => $offer->status,
            ...(request()->is('api/v1/admin/*') ? ['inventories' => $offer->inventories->map(fn ($item) => ['id' => $item->id, 'warehouse_id' => $item->warehouse_id, 'stock' => $item->availableQuantity(), 'reserved' => (int) $item->reserved_quantity, 'low_stock_threshold' => (int) $item->low_stock_threshold])->values()] : []),
            'stock' => $offer->relationLoaded('inventories') ? $offer->inventories->sum(fn ($item) => $item->availableQuantity()) : 0,
            'low_stock_threshold' => $offer->relationLoaded('inventories') ? $offer->inventories->max('low_stock_threshold') : 0,
            'is_best_price' => $bestPrice !== null && (int) $offer->price === $bestPrice,
            'seller' => $offer->relationLoaded('seller') && $offer->seller ? [
                'id' => $offer->seller->id,
                'name' => $offer->seller->name,
                'status' => $offer->seller->status ?? null,
                'logo_path' => $offer->seller->logo_path,
                'rating_average' => (float) ($offer->seller->rating_average ?? 5),
                'rating_count' => (int) ($offer->seller->rating_count ?? 0),
                'satisfaction_rate' => (float) ($offer->seller->satisfaction_rate ?? 100),
                'on_time_delivery_rate' => (float) ($offer->seller->on_time_delivery_rate ?? 100),
                'successful_orders' => (int) ($offer->seller->successful_orders ?? 0),
                'performance_badge' => $offer->seller->performance_badge ?: 'عملکرد بسیار خوب',
            ] : null,
        ];
    }
}
