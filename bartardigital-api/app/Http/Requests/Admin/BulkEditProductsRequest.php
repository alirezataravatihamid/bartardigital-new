<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Services\Catalog\BulkProductSnapshot;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class BulkEditProductsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $keys = implode(',', [...BulkProductSnapshot::PRODUCT_FIELDS, ...BulkProductSnapshot::OFFER_FIELDS, 'offer_id', 'warehouse_id']);

        return [
            'request_key' => ['sometimes', 'uuid'],
            'rows' => ['required', 'array', 'min:1', 'max:200'],
            'rows.*.id' => ['required', 'string', 'distinct', 'exists:products,id'],
            'rows.*.expected_revision' => ['required', 'string', 'size:64'],
            'rows.*.changes' => ['required', 'array:'.$keys, 'min:1'],
            'rows.*.changes.name' => ['sometimes', 'required', 'string', 'max:250'],
            'rows.*.changes.sku' => ['sometimes', 'nullable', 'string', 'max:100'],
            'rows.*.changes.category_id' => ['sometimes', 'required', 'string', 'exists:product_categories,id'],
            'rows.*.changes.brand_id' => ['sometimes', 'nullable', 'string', 'exists:brands,id'],
            'rows.*.changes.status' => ['sometimes', Rule::in(['draft', 'published', 'archived'])],
            'rows.*.changes.catalog_visibility' => ['sometimes', Rule::in(['visible', 'catalog', 'search', 'hidden'])],
            'rows.*.changes.catalog_order' => ['sometimes', 'integer', 'min:0', 'max:2147483647'],
            'rows.*.changes.badge_text' => ['sometimes', 'nullable', 'string', 'max:80'],
            'rows.*.changes.thumbnail_path' => ['sometimes', 'nullable', 'string', 'max:500'],
            'rows.*.changes.short_description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'rows.*.changes.is_featured' => ['sometimes', 'boolean'],
            'rows.*.changes.allow_reviews' => ['sometimes', 'boolean'],
            'rows.*.changes.sale_starts_at' => ['sometimes', 'nullable', 'date'],
            'rows.*.changes.sale_ends_at' => ['sometimes', 'nullable', 'date'],
            'rows.*.changes.published_at' => ['sometimes', 'nullable', 'date'],
            'rows.*.changes.sale_countdown_enabled' => ['sometimes', 'boolean'],
            'rows.*.changes.pricing_reference' => ['sometimes', 'nullable', 'string', 'max:120'],
            'rows.*.changes.auto_pricing_enabled' => ['sometimes', 'boolean'],
            'rows.*.changes.buy_price' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:9000000000000'],
            'rows.*.changes.min_profit' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:9000000000000'],
            'rows.*.changes.offer_id' => ['sometimes', 'nullable', 'string', 'exists:seller_offers,id'],
            'rows.*.changes.price' => ['sometimes', 'integer', 'min:0', 'max:9000000000000'],
            'rows.*.changes.compare_at_price' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:9000000000000'],
            'rows.*.changes.stock' => ['sometimes', 'integer', 'min:0', 'max:100000000'],
            'rows.*.changes.warehouse_id' => ['sometimes', 'nullable', 'string', 'exists:warehouses,id'],
            'rows.*.changes.low_stock_threshold' => ['sometimes', 'integer', 'min:0', 'max:100000000'],
            'rows.*.changes.offer_status' => ['sometimes', Rule::in(['active', 'inactive', 'out_of_stock'])],
        ];
    }
}
