<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class UpsertMenuItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'parent_id' => ['nullable', 'ulid', 'exists:cms_menu_items,id'],
            'content_id' => ['nullable', 'ulid', 'exists:cms_contents,id'],
            'label' => ['required', 'string', 'max:150'],
            'url' => ['nullable', 'string', 'max:2048'],
            'target' => ['sometimes', Rule::in(['_self', '_blank'])],
            'css_classes' => ['nullable', 'array'],
            'css_classes.*' => ['string', 'max:100'],
            'position' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
