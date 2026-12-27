<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFieldRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'label' => ['required', 'string', 'max:150'],
            'key' => ['required', 'alpha_dash', 'max:100'],
            'type' => [
                'required',
                Rule::in([
                    'text', 'textarea', 'rich_text', 'number', 'email', 'url',
                    'boolean', 'select', 'multi_select', 'radio', 'checkbox',
                    'date', 'datetime', 'color', 'image', 'file', 'relationship',
                    'repeater', 'group', 'json',
                ]),
            ],
            'instructions' => ['nullable', 'string'],
            'is_required' => ['sometimes', 'boolean'],
            'settings' => ['nullable', 'array'],
            'position' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
