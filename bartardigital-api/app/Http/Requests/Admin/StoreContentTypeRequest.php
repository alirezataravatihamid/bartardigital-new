<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreContentTypeRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:100'],
            'key' => [
                'required',
                'string',
                'max:80',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('cms_content_types', 'key'),
            ],
            'singular_label' => ['required', 'string', 'max:100'],
            'plural_label' => ['required', 'string', 'max:100'],
            'route_prefix' => [
                'required',
                'string',
                'max:100',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('cms_content_types', 'route_prefix'),
            ],
            'is_public' => ['sometimes', 'boolean'],
            'is_hierarchical' => ['sometimes', 'boolean'],
            'supports' => ['required', 'array'],
            'supports.*' => ['string', 'max:80'],
            'settings' => ['nullable', 'array'],
        ];
    }
}
