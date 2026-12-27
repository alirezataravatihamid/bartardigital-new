<?php

declare(strict_types=1);

namespace App\Services\Pricing;

use App\Models\AutoPricingRule;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Warehouse;
use App\Services\Catalog\BulkOfferWriter;
use App\Services\Catalog\BulkProductSnapshot;
use App\Services\Catalog\CatalogCache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class AutoPricingService
{
    public function __construct(private BulkProductSnapshot $snapshots, private BulkOfferWriter $offers, private CatalogCache $cache) {}

    public function runRule(AutoPricingRule $rule, ?array $productIds = null): array
    {
        $limit = max(1, min(500, (int) $this->setting('pricing.batch_limit', 50)));
        $query = Product::query()->where('auto_pricing_enabled', true)
            ->when($rule->category_id, fn ($q) => $q->where('category_id', $rule->category_id))
            ->when($productIds, fn ($q) => $q->whereIn('id', $productIds))
            ->whereNotNull('pricing_reference')
            ->orderByRaw('pricing_updated_at IS NULL DESC')->orderBy('pricing_updated_at');

        $updated = 0;
        $failed = 0;
        $skipped = 0;
        $errors = [];
        foreach ($query->limit($productIds ? min(500, count($productIds)) : $limit)->get() as $product) {
            try {
                $changed = $this->priceProduct($product, $rule);
                $changed ? $updated++ : $skipped++;
            } catch (\Throwable $e) {
                $failed++;
                if (count($errors) < 10) {
                    $errors[] = ['product_id' => $product->id, 'message' => $e->getMessage()];
                }
            }
        }

        $rule->update([
            'last_run_at' => now(),
            'next_run_at' => now()->addMinutes(max(1, (int) $rule->interval_minutes)),
        ]);

        return compact('updated', 'failed', 'skipped', 'errors');
    }

    public function runDue(): array
    {
        $summary = ['rules' => 0, 'updated' => 0, 'failed' => 0, 'skipped' => 0];
        AutoPricingRule::query()->where('is_active', true)
            ->where(fn ($q) => $q->whereNull('next_run_at')->orWhere('next_run_at', '<=', now()))
            ->orderBy('next_run_at')->limit(20)->get()->each(function (AutoPricingRule $rule) use (&$summary): void {
                $result = $this->runRule($rule);
                $summary['rules']++;
                $summary['updated'] += $result['updated'];
                $summary['failed'] += $result['failed'];
                $summary['skipped'] += $result['skipped'];
            });

        return $summary;
    }

    public function providerStatus(array $sites = []): array
    {
        $url = (string) $this->setting('pricing.dalga_status_url', 'https://dalga.bartardigital.com/api/check-dalga-status/');
        $response = Http::withToken($this->token())->acceptJson()->timeout(12)->get($url, ['sites' => implode(',', $sites)]);

        return ['ok' => $response->successful(), 'status' => $response->status(), 'data' => $response->json()];
    }

    public function productPreview(string $reference, string $category, array $buySources = [], array $sellSources = []): array
    {
        $payload = $this->fetch($reference, $category, $buySources, $sellSources);

        return [
            'reference' => $reference,
            'category' => $category,
            'name' => data_get($payload, 'product.name') ?? data_get($payload, 'name') ?? data_get($payload, 'title') ?? data_get($payload, 'model'),
            'sku' => data_get($payload, 'product.sku') ?? data_get($payload, 'sku') ?? data_get($payload, 'code'),
            'brand' => data_get($payload, 'product.brand.name') ?? data_get($payload, 'product.brand') ?? data_get($payload, 'brand.name') ?? data_get($payload, 'brand'),
            'description' => data_get($payload, 'product.description') ?? data_get($payload, 'description'),
            'specifications' => data_get($payload, 'product.specifications') ?? data_get($payload, 'specifications') ?? data_get($payload, 'features') ?? [],
            'buy_price' => (int) data_get($payload, 'buy_sites.min_price', 0),
            'sell_price' => (int) data_get($payload, 'sell_sites.min_price', 0),
            'buy_source' => data_get($payload, 'buy_sites.source'),
            'sell_source' => data_get($payload, 'sell_sites.source'),
            'image' => data_get($payload, 'product.image') ?? data_get($payload, 'image'),
            'gallery' => $this->normalizeImages(data_get($payload, 'product.images') ?? data_get($payload, 'images') ?? data_get($payload, 'gallery') ?? []),
            'raw' => $payload,
        ];
    }

    private function normalizeImages(mixed $value): array
    {
        if (! is_array($value)) {
            return [];
        }
        $images = [];
        foreach ($value as $item) {
            $url = is_string($item) ? $item : (is_array($item) ? ($item['url'] ?? $item['src'] ?? $item['image'] ?? null) : null);
            if (is_string($url) && trim($url) !== '') {
                $images[] = trim($url);
            }
        }

        return array_values(array_unique($images));
    }

    private function priceProduct(Product $product, AutoPricingRule $rule): bool
    {
        $product = $product->fresh('variants.offers.inventories');
        $revision = $this->snapshots->revision($product);
        $buySources = array_values(array_filter((array) $rule->buy_sources));
        $sellSources = array_values(array_filter((array) $rule->sell_sources));
        $hasBuyPrice = (int) ($product->buy_price ?? 0) > 0;
        $payload = $this->fetch((string) $product->pricing_reference, (string) $rule->category_key, $hasBuyPrice ? [] : $buySources, $sellSources);

        $buyMin = (int) data_get($payload, 'buy_sites.min_price', 0);
        $sellMin = (int) data_get($payload, 'sell_sites.min_price', 0);
        $source = (string) data_get($payload, 'buy_sites.source', '');
        $baseBuy = $hasBuyPrice ? (int) $product->buy_price : $buyMin;
        $profitable = $baseBuy > 0 ? $this->withProfit($product, $rule, $baseBuy) : 0;
        $competitive = $sellMin > 0 ? (int) round($sellMin * (1 - ((float) $rule->competition_percentage / 100))) : 0;
        $price = max($profitable, $competitive);

        DB::transaction(function () use ($product, $rule, $price, $source, $revision): void {
            $product = Product::query()->lockForUpdate()->findOrFail($product->id);
            $product->load([
                'variants' => fn ($query) => $query->orderBy('id')->lockForUpdate(),
                'variants.offers' => fn ($query) => $query->orderBy('id')->lockForUpdate(),
                'variants.offers.inventories' => fn ($query) => $query->orderBy('id')->lockForUpdate(),
            ]);
            if (! hash_equals($revision, $this->snapshots->revision($product))) {
                throw new RuntimeException('محصول یا موجودی هنگام دریافت قیمت تغییر کرده است؛ قیمت خودکار ثبت نشد.');
            }
            if ($price <= 0) {
                if ($rule->disable_when_unpriced) {
                    $this->markUnavailable($product);
                }
                $product->update(['price_source' => null, 'pricing_updated_at' => now()]);

                return;
            }
            $variant = $product->variants->where('is_active', true)->sortBy('id')->first();
            if (! $variant) {
                throw new RuntimeException('برای محصول نسخه فعال وجود ندارد.');
            }
            $offer = $variant->offers->sortBy('price')->first();
            if (! $offer) {
                throw new RuntimeException('برای محصول پیشنهاد فروش وجود ندارد.');
            }
            $this->offers->resolve($product, ['offer_id' => $offer->id, 'price' => $price]);
            $warehouse = Warehouse::query()->where('seller_id', $offer->seller_id)->where('is_active', true)->orderBy('id')->first()
                ?? Warehouse::query()->firstOrCreate(['seller_id' => $offer->seller_id, 'code' => 'seller-'.$offer->seller_id], ['name' => 'انبار اصلی', 'is_active' => true]);
            if (! $warehouse->is_active) {
                throw new RuntimeException('انبار اصلی فروشنده فعال نیست.');
            }
            $inventory = Inventory::query()->firstOrCreate(
                ['offer_id' => $offer->id, 'warehouse_id' => $warehouse->id],
                ['quantity' => 0, 'reserved_quantity' => 0, 'low_stock_threshold' => 0],
            );
            $quantity = max((int) $inventory->reserved_quantity, max(0, (int) $rule->stock_quantity));
            $this->offers->adjust($inventory, $quantity - (int) $inventory->quantity, null, 'dalga:auto');
            $totalStock = (int) $offer->inventories()->get()->sum(fn (Inventory $item): int => $item->availableQuantity());
            $status = $offer->status === 'inactive' ? 'inactive' : ($totalStock > 0 ? 'active' : 'out_of_stock');
            $this->offers->write($product, $offer, ['price' => $price, 'offer_status' => $status], null, 'dalga:auto');
            $product->update(['price_source' => $source ?: 'dalga', 'pricing_updated_at' => now()]);
        }, 3);
        $this->cache->bump();

        return $price > 0;
    }

    private function withProfit(Product $product, AutoPricingRule $rule, int $basePrice): int
    {
        if ((int) ($product->min_profit ?? 0) > 0) {
            return (int) round($basePrice + ((int) $product->min_profit * ((float) $rule->profit_multiplier / 100)));
        }
        foreach ((array) $rule->profit_ranges as $range) {
            $min = (int) ($range['min'] ?? 0);
            $max = (int) ($range['max'] ?? PHP_INT_MAX);
            if ($basePrice < $min || $basePrice >= $max) {
                continue;
            }
            $raw = ($range['type'] ?? 'fixed') === 'percent'
                ? $basePrice * ((float) ($range['profit'] ?? 0) / 100)
                : (float) ($range['profit'] ?? 0);

            return (int) round($basePrice + ($raw * ((float) $rule->profit_multiplier / 100)));
        }

        return $basePrice;
    }

    private function fetch(string $reference, string $category, array $buySources, array $sellSources): array
    {
        $url = (string) $this->setting('pricing.dalga_base_url', 'https://dalga.bartardigital.com/api/mobiles/');
        $response = Http::withToken($this->token())->acceptJson()->timeout(30)->get($url, [
            'id' => $reference,
            'category' => $category,
            'buy_sites' => implode(',', $buySources),
            'sell_sites' => implode(',', $sellSources),
        ]);
        if (! $response->successful()) {
            throw new RuntimeException('سرویس قیمت‌گذاری پاسخ معتبر نداد (HTTP '.$response->status().').');
        }
        $data = $response->json();
        if (! is_array($data)) {
            throw new RuntimeException('پاسخ سرویس قیمت‌گذاری نامعتبر است.');
        }

        return $data;
    }

    private function markUnavailable(Product $product): void
    {
        foreach ($product->variants as $variant) {
            foreach ($variant->offers as $offer) {
                if ($offer->status !== 'inactive') {
                    $offer->update(['status' => 'out_of_stock']);
                }
                foreach ($offer->inventories as $inventory) {
                    $this->offers->adjust($inventory, (int) $inventory->reserved_quantity - (int) $inventory->quantity, null, 'dalga:auto');
                }
                $this->offers->recordPrice($product, $offer);
            }
        }
    }

    private function token(): string
    {
        $token = (string) $this->setting('pricing.dalga_token', '');
        if ($token === '') {
            throw new RuntimeException('توکن سرویس Dalga در تنظیمات ثبت نشده است.');
        }

        return $token;
    }

    private function setting(string $key, mixed $default): mixed
    {
        return Setting::query()->where('key', $key)->first()?->value ?? $default;
    }
}
