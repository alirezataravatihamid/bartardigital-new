<?php

declare(strict_types=1);

namespace App\Services\Catalog;

use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\ProductPriceHistory;
use App\Models\Seller;
use App\Models\SellerOffer;
use App\Models\Warehouse;
use App\Services\SlugService;
use Illuminate\Support\Facades\DB;

final readonly class ProductCatalogAdminService
{
    public function __construct(private SlugService $slugs) {}

    /** @param array<string,mixed> $data */
    public function create(array $data): Product
    {
        return DB::transaction(function () use ($data): Product {
            [$data, $variants, $offer, $seo, $warranties] = $this->extract($data);
            $data['slug'] = $this->uniqueSlug((string) ($data['slug'] ?? $data['name']));
            $data['status'] ??= 'draft';
            if ($data['status'] === 'published' && empty($data['published_at'])) $data['published_at'] = now();
            $product = Product::query()->create($data);
            if (is_array($variants)) $this->syncVariants($product, $variants);
            elseif (is_array($offer)) $this->upsertOffer($product, $offer);
            if (is_array($seo)) $this->saveSeo($product, $seo);
            if (is_array($warranties)) $this->syncWarranties($product, $warranties);
            return $this->loaded($product);
        });
    }

    /** @param array<string,mixed> $data */
    public function update(Product $product, array $data): Product
    {
        return DB::transaction(function () use ($product, $data): Product {
            [$data, $variants, $offer, $seo, $warranties] = $this->extract($data);
            if (array_key_exists('slug', $data)) {
                $data['slug'] = $this->uniqueSlug((string) (blank($data['slug']) ? ($data['name'] ?? $product->name) : $data['slug']), $product->id);
            } elseif (array_key_exists('name', $data) && blank($product->slug)) {
                $data['slug'] = $this->uniqueSlug((string) $data['name'], $product->id);
            }
            if (($data['status'] ?? null) === 'published' && empty($data['published_at']) && ! $product->published_at) {
                $data['published_at'] = now();
            }
            $product->fill($data)->save();
            if (is_array($variants)) $this->syncVariants($product, $variants);
            elseif (is_array($offer)) $this->upsertOffer($product, $offer);
            if (is_array($seo)) $this->saveSeo($product, $seo);
            if (is_array($warranties)) $this->syncWarranties($product, $warranties);
            return $this->loaded($product);
        });
    }

    public function delete(Product $product): void { $product->delete(); }

    /** @param array<string,mixed> $data @return array{array<string,mixed>,mixed,mixed,mixed,mixed} */
    private function extract(array $data): array
    {
        $variants = $data['variants'] ?? null;
        $offer = $data['offer'] ?? null;
        $seo = $data['seo'] ?? null;
        $warranties = $data['warranties'] ?? null;
        unset($data['variants'], $data['offer'], $data['seo'], $data['warranties']);
        return [$data, $variants, $offer, $seo, $warranties];
    }

    /** @param list<array<string,mixed>> $variants */
    private function syncVariants(Product $product, array $variants): void
    {
        $keptIds = [];
        foreach ($variants as $row) {
            $seller = $this->seller($row['seller_id'] ?? null);
            $warehouse = $this->warehouse($seller);
            $variant = isset($row['id'])
                ? ProductVariant::query()->where('product_id', $product->id)->find($row['id'])
                : null;
            if (! $variant) $variant = ProductVariant::query()->firstOrNew(['product_id' => $product->id, 'sku' => $row['sku']]);
            $variant->fill([
                'name' => $row['name'], 'sku' => $row['sku'], 'attributes' => $row['attributes'] ?? [], 'image_path' => $row['image_path'] ?? null,
                'weight_grams' => $row['weight_grams'] ?? null, 'is_active' => true,
            ])->save();
            $keptIds[] = $variant->id;
            $offer = SellerOffer::query()->updateOrCreate(
                ['seller_id' => $seller->id, 'variant_id' => $variant->id],
                ['seller_sku' => $row['sku'], 'price' => $row['price'], 'compare_at_price' => $row['compare_at_price'] ?? null,
                    'warranty' => $row['warranty'] ?? null, 'status' => ((int) ($row['stock'] ?? 0)) > 0 ? 'active' : 'out_of_stock'],
            );
            Inventory::query()->updateOrCreate(
                ['offer_id' => $offer->id, 'warehouse_id' => $warehouse->id],
                ['quantity' => (int) ($row['stock'] ?? 0), 'reserved_quantity' => 0,
                    'low_stock_threshold' => (int) ($row['low_stock_threshold'] ?? 0)],
            );
            $this->capturePrice($product, $variant, $offer, (int) ($row['stock'] ?? 0));
        }

        ProductVariant::query()->where('product_id', $product->id)
            ->when($keptIds !== [], fn ($query) => $query->whereNotIn('id', $keptIds))
            ->update(['is_active' => false]);
    }


    /** @param list<array<string,mixed>> $warranties */
    private function syncWarranties(Product $product, array $warranties): void
    {
        $sync = [];
        $defaultSeen = false;
        foreach ($warranties as $index => $row) {
            $isDefault = ! $defaultSeen && (bool) ($row['is_default'] ?? false);
            if ($isDefault) $defaultSeen = true;
            $sync[(string) $row['warranty_id']] = [
                'pricing_type' => $row['pricing_type'] ?? null,
                'amount' => $row['amount'] ?? null,
                'max_amount' => $row['max_amount'] ?? null,
                'is_default' => $isDefault,
                'position' => (int) ($row['position'] ?? $index),
            ];
        }
        $product->warranties()->sync($sync);
    }

    private function capturePrice(Product $product, ProductVariant $variant, SellerOffer $offer, int $stock): void
    {
        $last = ProductPriceHistory::query()
            ->where('offer_id', $offer->id)
            ->latest('captured_at')
            ->first();

        if ($last && (int) $last->price === (int) $offer->price
            && (int) ($last->compare_at_price ?? 0) === (int) ($offer->compare_at_price ?? 0)
            && (int) $last->stock === $stock) {
            return;
        }

        ProductPriceHistory::query()->create([
            'product_id' => $product->id,
            'variant_id' => $variant->id,
            'offer_id' => $offer->id,
            'price' => (int) $offer->price,
            'compare_at_price' => $offer->compare_at_price ? (int) $offer->compare_at_price : null,
            'stock' => $stock,
            'captured_at' => now(),
        ]);
    }

    /** @param array<string,mixed> $offer */
    private function upsertOffer(Product $product, array $offer): void
    {
        $this->syncVariants($product, [[
            'name' => $offer['variant_name'] ?? 'نسخه اصلی',
            'sku' => $offer['variant_sku'] ?? ($product->sku ?: 'VAR-'.$product->id),
            'attributes' => [], 'price' => $offer['price'], 'compare_at_price' => $offer['compare_at_price'] ?? null,
            'warranty' => $offer['warranty'] ?? null, 'stock' => $offer['stock'] ?? 0,
            'seller_id' => $offer['seller_id'] ?? null,
        ]]);
    }

    /** @param array<string,mixed> $seo */
    private function saveSeo(Product $product, array $seo): void
    {
        $product->seo()->updateOrCreate([], [
            'meta_title' => $seo['meta_title'] ?? $seo['title'] ?? null,
            'meta_description' => $seo['meta_description'] ?? $seo['description'] ?? null,
            'canonical_url' => $seo['canonical_url'] ?? null,
            'robots_index' => $seo['robots_index'] ?? ! str_contains((string) ($seo['robots'] ?? 'index,follow'), 'noindex'),
            'robots_follow' => $seo['robots_follow'] ?? ! str_contains((string) ($seo['robots'] ?? 'index,follow'), 'nofollow'),
            'robots_noarchive' => $seo['robots_noarchive'] ?? false,
            'robots_nosnippet' => $seo['robots_nosnippet'] ?? false,
            'robots_noimageindex' => $seo['robots_noimageindex'] ?? false,
            'focus_keyphrase' => $seo['focus_keyphrase'] ?? null,
            'keyphrase_synonyms' => $seo['keyphrase_synonyms'] ?? [],
            'is_cornerstone' => $seo['is_cornerstone'] ?? false,
            'og_title' => $seo['og_title'] ?? null,
            'og_description' => $seo['og_description'] ?? null,
            'og_image' => $seo['og_image'] ?? null,
            'twitter_card' => $seo['twitter_card'] ?? 'summary_large_image',
            'twitter_title' => $seo['twitter_title'] ?? null,
            'twitter_description' => $seo['twitter_description'] ?? null,
            'twitter_image' => $seo['twitter_image'] ?? null,
            'schema_type' => $seo['schema_type'] ?? 'Product',
            'schema_json' => $seo['schema_json'] ?? null,
            'breadcrumb_title' => $seo['breadcrumb_title'] ?? null,
            'sitemap_priority' => $seo['sitemap_priority'] ?? 0.8,
            'sitemap_changefreq' => $seo['sitemap_changefreq'] ?? 'weekly',
            'exclude_from_sitemap' => $seo['exclude_from_sitemap'] ?? false,
        ]);
    }

    private function seller(?string $id): Seller
    {
        return $id ? Seller::query()->findOrFail($id) : Seller::query()->firstOrCreate(
            ['slug' => 'bartardigital'], ['name' => 'برتر دیجیتال', 'status' => 'active', 'commission_rate' => 0],
        );
    }

    private function warehouse(Seller $seller): Warehouse
    {
        return Warehouse::query()->where('seller_id', $seller->id)->where('is_active', true)->orderBy('id')->first()
            ?? Warehouse::query()->firstOrCreate(
                ['seller_id' => $seller->id, 'code' => 'seller-'.$seller->id], ['name' => 'انبار اصلی', 'is_active' => true],
            );
    }

    private function loaded(Product $product): Product
    {
        return $product->fresh(['brand', 'category', 'variants.offers.seller', 'variants.offers.inventories', 'reviews', 'seo', 'warranties']);
    }

    private function uniqueSlug(string $value, ?string $ignore = null): string
    {
        $base = $this->slugs->normalize($value);
        $slug = $base;
        $index = 2;
        while (Product::withTrashed()->when($ignore, fn ($query) => $query->whereKeyNot($ignore))->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$index++;
        }
        return $slug;
    }
}
