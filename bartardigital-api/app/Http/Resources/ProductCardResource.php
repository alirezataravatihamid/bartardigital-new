<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ProductCardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $offers = $this->relationLoaded('variants')
            ? $this->variants->flatMap(fn ($variant) => $variant->relationLoaded('offers') ? $variant->offers : collect())
            : collect();
        $activeOffers = $offers->where('status', 'active');
        $bestOffer = $activeOffers
            ->filter(fn ($offer) => ! $offer->relationLoaded('inventories') || $offer->inventories->sum(fn ($item) => $item->availableQuantity()) > 0)
            ->sortBy('price')->first()
            ?? $activeOffers->sortBy('price')->first();
        $inventory = $activeOffers->flatMap(fn ($offer) => $offer->relationLoaded('inventories') ? $offer->inventories : collect());
        $price = $bestOffer ? (int) $bestOffer->price : ($activeOffers->min('price') !== null ? (int) $activeOffers->min('price') : null);
        $compareAt = $bestOffer?->compare_at_price ?: $activeOffers->filter(fn ($offer) => $offer->compare_at_price)->min('compare_at_price');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'thumbnail_path' => $this->thumbnail_path,
            'badge_text' => $this->badge_text,
            'is_featured' => (bool) $this->is_featured,
            'sale_starts_at' => $this->sale_starts_at?->toIso8601String(),
            'sale_ends_at' => $this->sale_ends_at?->toIso8601String(),
            'sale_countdown_enabled' => (bool) ($this->sale_countdown_enabled ?? false),
            'price' => $price,
            'compare_at_price' => $compareAt !== null ? (int) $compareAt : null,
            'stock' => $inventory->sum(fn ($item) => (int) $item->quantity - (int) $item->reserved_quantity),
            'seller_count' => $activeOffers->pluck('seller_id')->filter()->unique()->count(),
            'rating_average' => round((float) ($this->approved_rating_average ?? 0), 1),
            'reviews_count' => (int) ($this->approved_reviews_count ?? 0),
            'best_offer' => $bestOffer ? [
                'id' => $bestOffer->id,
                'price' => (int) $bestOffer->price,
                'compare_at_price' => $bestOffer->compare_at_price ? (int) $bestOffer->compare_at_price : null,
                'stock' => $bestOffer->relationLoaded('inventories') ? $bestOffer->inventories->sum(fn ($item) => $item->availableQuantity()) : 0,
                'is_active' => true,
                'is_best_price' => true,
            ] : null,
            'brand' => $this->relationLoaded('brand') && $this->brand ? [
                'id' => $this->brand->id,
                'name' => $this->brand->name,
                'slug' => $this->brand->slug,
                'logo_path' => $this->brand->logo_path,
            ] : null,
            'category' => $this->relationLoaded('category') && $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
                'image_path' => $this->category->image_path,
            ] : null,
        ];
    }
}
