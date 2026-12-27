<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Validation\Rule;

final class UpdateRedirectRequest extends StoreRedirectRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $redirect = $this->route('redirect');

        return [
            'source_path' => [
                'sometimes',
                'required',
                'string',
                'max:2048',
                Rule::unique('seo_redirects', 'source_path')->ignore($redirect?->id),
            ],
            'target_url' => ['sometimes', 'required', 'string', 'max:2048'],
            'status_code' => ['sometimes', 'integer', Rule::in([301, 302, 307, 308])],
            'is_regex' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
