<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class BulkUpdateProductsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'ids' => ['required', 'array', 'min:1', 'max:100000'],
            'ids.*' => ['required', 'string', 'distinct', 'exists:products,id'],
            'changes' => ['required', 'array', 'min:1'],
            'changes.category_id' => ['sometimes', 'nullable', 'string', 'exists:product_categories,id'],
            'changes.brand_id' => ['sometimes', 'nullable', 'string', 'exists:brands,id'],
            'changes.status' => ['sometimes', Rule::in(['draft', 'published', 'archived'])],
            'changes.short_description' => ['sometimes', 'nullable', 'string', 'max:65535'],
            'changes.published_at' => ['sometimes', 'nullable', 'date'],
        ];
    }
}
