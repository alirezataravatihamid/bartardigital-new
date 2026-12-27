<?php

declare(strict_types=1);

namespace App\Services\Seo;

use App\Models\Brand;
use App\Models\CmsContent;
use App\Models\Product;
use App\Models\ProductCategory;
use Illuminate\Support\Collection;

final class SitemapService
{
    public function entries(): Collection
    {
        $contents = CmsContent::query()->publiclyVisible()->with(['seo', 'type'])->whereDoesntHave('seo', fn ($q) => $q->where('exclude_from_sitemap',
            true)->orWhere('robots_index', false))->get()->map(function ($content): array {
            $baseUrl = rtrim((string) config('app.storefront_url', 'http://localhost:3000'), '/');
            $path = $content->type?->key === 'page'
                ? '/'.$content->slug
                : '/blog/'.$content->slug;

            return [
                'loc' => $baseUrl.$path,
                'lastmod' => $content->updated_at?->toAtomString(),
                'changefreq' => $content->seo?->sitemap_changefreq ?? 'weekly',
                'priority' => $content->seo?->sitemap_priority ?? '0.5',
            ];
        });
        $products = Product::query()->published()->with('seo')->whereDoesntHave('seo', fn ($q) => $q->where('exclude_from_sitemap',
            true)->orWhere('robots_index', false))->get()->map(fn ($x) => ['loc' => rtrim((string) config('app.storefront_url', 'http://localhost:3000'),
            '/') . '/product/' . $x->slug, 'lastmod' => $x->updated_at?->toAtomString(), 'changefreq' => $x->seo?->sitemap_changefreq ?? 'weekly',
            'priority' => $x->seo?->sitemap_priority ?? '0.7']);
        $baseUrl = rtrim((string) config('app.storefront_url', 'http://localhost:3000'), '/');
        $landingPages = collect([
            ['loc' => $baseUrl.'/', 'lastmod' => null, 'changefreq' => 'daily', 'priority' => '1.0'],
            ['loc' => $baseUrl.'/products', 'lastmod' => null, 'changefreq' => 'daily', 'priority' => '0.8'],
            ['loc' => $baseUrl.'/blog', 'lastmod' => null, 'changefreq' => 'daily', 'priority' => '0.7'],
        ]);
        foreach (['category' => ProductCategory::class, 'brand' => Brand::class] as $path => $model) {
            $pages = $model::query()->where('is_active', true)->get(['slug', 'updated_at']);
            foreach ($pages as $page) {
                $landingPages->push([
                    'loc' => $baseUrl.'/'.$path.'/'.rawurlencode($page->slug),
                    'lastmod' => $page->updated_at?->toAtomString(),
                    'changefreq' => 'weekly',
                    'priority' => '0.6',
                ]);
            }
        }

        return $landingPages->concat($contents)->concat($products);
    }
}
