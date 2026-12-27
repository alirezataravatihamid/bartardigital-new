<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFieldGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'key' => ['required', 'alpha_dash', 'max:100', Rule::unique('cms_field_groups', 'key')],
            'location_rules' => ['required', 'array', 'min:1'],
            'location_rules.*.parameter' => ['required', 'string', 'max:100'],
            'location_rules.*.operator' => ['required', Rule::in(['equals', 'not_equals'])],
            'location_rules.*.value' => ['required'],
            'position' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
