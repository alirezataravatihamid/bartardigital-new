<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Validation\Rule;

final class UpdateContentTypeRequest extends StoreContentTypeRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $contentType = $this->route('content_type');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'key' => [
                'sometimes',
                'required',
                'string',
                'max:80',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('cms_content_types', 'key')->ignore($contentType?->id),
            ],
            'singular_label' => ['sometimes', 'required', 'string', 'max:100'],
            'plural_label' => ['sometimes', 'required', 'string', 'max:100'],
            'route_prefix' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('cms_content_types', 'route_prefix')->ignore($contentType?->id),
            ],
            'is_public' => ['sometimes', 'boolean'],
            'is_hierarchical' => ['sometimes', 'boolean'],
            'supports' => ['sometimes', 'required', 'array'],
            'supports.*' => ['string', 'max:80'],
            'settings' => ['nullable', 'array'],
        ];
    }
}
