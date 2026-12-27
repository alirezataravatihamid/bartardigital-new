<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\ProductCategory;
use App\Services\SlugService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class CatalogController extends Controller
{
    public function __construct(private SlugService $slugs) {}

    public function categories(): JsonResponse
    {
        return response()->json(['data' => ProductCategory::query()
            ->with(['parent:id,name', 'seo'])
            ->withCount('products')->orderBy('position')->get()]);
    }

    public function category(ProductCategory $category): JsonResponse
    {
        return response()->json(['data' => $category->load(['parent:id,name', 'children:id,parent_id,name', 'seo'])]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $data = $this->categoryData($request);
        $seo = $data['seo'] ?? null;
        unset($data['seo']);
        $data['slug'] = $this->unique(ProductCategory::class, (string) ($data['slug'] ?? $data['name']));
        $category = ProductCategory::query()->create($data);
        if (is_array($seo)) $this->saveSeo($category, $seo, 'CollectionPage');
        return response()->json(['data' => $category->load('seo')], 201);
    }

    public function updateCategory(Request $request, ProductCategory $category): JsonResponse
    {
        $data = $this->categoryData($request, $category);
        $seo = $data['seo'] ?? null;
        unset($data['seo']);
        if (array_key_exists('slug', $data)) $data['slug'] = $this->unique(ProductCategory::class, (string) $data['slug'], $category->id);
        $category->update($data);
        if (is_array($seo)) $this->saveSeo($category, $seo, 'CollectionPage');
        return response()->json(['data' => $category->fresh()->load('seo')]);
    }

    public function destroyCategory(ProductCategory $category): JsonResponse
    {
        abort_if($category->products()->exists(), 422, 'این دسته دارای محصول است.');
        abort_if($category->children()->exists(), 422, 'ابتدا زیردسته‌ها را منتقل یا حذف کنید.');
        $category->seo()->delete();
        $category->delete();
        return response()->json(['message' => 'دسته حذف شد.']);
    }

    public function brands(): JsonResponse
    {
        return response()->json(['data' => Brand::query()->with('seo')->withCount('products')->orderBy('name')->get()]);
    }

    public function brand(Brand $brand): JsonResponse
    {
        return response()->json(['data' => $brand->load('seo')]);
    }

    public function storeBrand(Request $request): JsonResponse
    {
        $data = $this->brandData($request);
        $seo = $data['seo'] ?? null;
        unset($data['seo']);
        $data['slug'] = $this->unique(Brand::class, (string) ($data['slug'] ?? $data['name']));
        $brand = Brand::query()->create($data);
        if (is_array($seo)) $this->saveSeo($brand, $seo, 'Brand');
        return response()->json(['data' => $brand->load('seo')], 201);
    }

    public function updateBrand(Request $request, Brand $brand): JsonResponse
    {
        $data = $this->brandData($request, $brand);
        $seo = $data['seo'] ?? null;
        unset($data['seo']);
        if (array_key_exists('slug', $data)) $data['slug'] = $this->unique(Brand::class, (string) $data['slug'], $brand->id);
        $brand->update($data);
        if (is_array($seo)) $this->saveSeo($brand, $seo, 'Brand');
        return response()->json(['data' => $brand->fresh()->load('seo')]);
    }

    public function destroyBrand(Brand $brand): JsonResponse
    {
        abort_if($brand->products()->exists(), 422, 'این برند دارای محصول است.');
        $brand->seo()->delete();
        $brand->delete();
        return response()->json(['message' => 'برند حذف شد.']);
    }

    /** @return array<string,mixed> */
    private function categoryData(Request $request, ?ProductCategory $category = null): array
    {
        return $request->validate([
            'parent_id' => ['nullable', 'string', 'exists:product_categories,id', Rule::notIn(array_filter([$category?->id]))],
            'name' => [$category ? 'sometimes' : 'required', 'string', 'max:160'],
            'slug' => ['sometimes', 'nullable', 'string', 'max:180'],
            'description' => ['sometimes', 'nullable', 'string'],
            'image_path' => ['sometimes', 'nullable', 'string', 'max:500'],
            'meta_title' => ['sometimes', 'nullable', 'string', 'max:70'],
            'meta_description' => ['sometimes', 'nullable', 'string', 'max:200'],
            'seo_content_top' => ['sometimes', 'nullable', 'string'],
            'seo_content_bottom' => ['sometimes', 'nullable', 'string'],
            'seo_faq' => ['sometimes', 'nullable', 'array', 'max:100'],
            'seo_faq.*.question' => ['required_with:seo_faq', 'string', 'max:500'],
            'seo_faq.*.answer' => ['required_with:seo_faq', 'string'],
            'filter_schema' => ['sometimes', 'nullable', 'array'],
            'landing_layout' => ['sometimes', 'nullable', 'array'],
            'position' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
            'seo' => ['sometimes', 'nullable', 'array'],
            ...$this->seoRules(),
        ]);
    }

    /** @return array<string,mixed> */
    private function brandData(Request $request, ?Brand $brand = null): array
    {
        return $request->validate([
            'name' => [$brand ? 'sometimes' : 'required', 'string', 'max:160'],
            'slug' => ['sometimes', 'nullable', 'string', 'max:180'],
            'logo_path' => ['sometimes', 'nullable', 'string', 'max:500'],
            'description' => ['sometimes', 'nullable', 'string'],
            'meta_title' => ['sometimes', 'nullable', 'string', 'max:70'],
            'meta_description' => ['sometimes', 'nullable', 'string', 'max:200'],
            'seo_content' => ['sometimes', 'nullable', 'string'],
            'seo_faq' => ['sometimes', 'nullable', 'array', 'max:100'],
            'seo_faq.*.question' => ['required_with:seo_faq', 'string', 'max:500'],
            'seo_faq.*.answer' => ['required_with:seo_faq', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'seo' => ['sometimes', 'nullable', 'array'],
            ...$this->seoRules(),
        ]);
    }

    /** @return array<string,mixed> */
    private function seoRules(): array
    {
        return [
            'seo.meta_title' => ['sometimes', 'nullable', 'string', 'max:70'],
            'seo.meta_description' => ['sometimes', 'nullable', 'string', 'max:200'],
            'seo.focus_keyphrase' => ['sometimes', 'nullable', 'string', 'max:255'],
            'seo.keyphrase_synonyms' => ['sometimes', 'nullable', 'array'],
            'seo.canonical_url' => ['sometimes', 'nullable', 'url', 'max:500'],
            'seo.robots_index' => ['sometimes', 'boolean'],
            'seo.robots_follow' => ['sometimes', 'boolean'],
            'seo.og_title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'seo.og_description' => ['sometimes', 'nullable', 'string', 'max:220'],
            'seo.og_image' => ['sometimes', 'nullable', 'string', 'max:500'],
            'seo.schema_type' => ['sometimes', 'nullable', 'string', 'max:80'],
            'seo.schema_json' => ['sometimes', 'nullable', 'array'],
            'seo.breadcrumb_title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'seo.sitemap_priority' => ['sometimes', 'numeric', 'between:0,1'],
            'seo.sitemap_changefreq' => ['sometimes', 'string', 'max:20'],
            'seo.exclude_from_sitemap' => ['sometimes', 'boolean'],
            'seo.is_cornerstone' => ['sometimes', 'boolean'],
        ];
    }

    /** @param Model&object{seo():mixed} $model @param array<string,mixed> $seo */
    private function saveSeo(Model $model, array $seo, string $schema): void
    {
        $model->seo()->updateOrCreate([], [
            'meta_title' => $seo['meta_title'] ?? null,
            'meta_description' => $seo['meta_description'] ?? null,
            'focus_keyphrase' => $seo['focus_keyphrase'] ?? null,
            'keyphrase_synonyms' => $seo['keyphrase_synonyms'] ?? [],
            'canonical_url' => $seo['canonical_url'] ?? null,
            'robots_index' => $seo['robots_index'] ?? true,
            'robots_follow' => $seo['robots_follow'] ?? true,
            'og_title' => $seo['og_title'] ?? null,
            'og_description' => $seo['og_description'] ?? null,
            'og_image' => $seo['og_image'] ?? null,
            'schema_type' => $seo['schema_type'] ?? $schema,
            'schema_json' => $seo['schema_json'] ?? null,
            'breadcrumb_title' => $seo['breadcrumb_title'] ?? null,
            'sitemap_priority' => $seo['sitemap_priority'] ?? 0.7,
            'sitemap_changefreq' => $seo['sitemap_changefreq'] ?? 'weekly',
            'exclude_from_sitemap' => $seo['exclude_from_sitemap'] ?? false,
            'is_cornerstone' => $seo['is_cornerstone'] ?? false,
        ]);
    }

    /** @param class-string<Model> $model */
    private function unique(string $model, string $value, ?string $ignore = null): string
    {
        $base = $this->slugs->normalize($value);
        $slug = $base;
        $index = 2;
        while ($model::query()->when($ignore, fn ($query) => $query->whereKeyNot($ignore))->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$index++;
        }
        return $slug;
    }
}
