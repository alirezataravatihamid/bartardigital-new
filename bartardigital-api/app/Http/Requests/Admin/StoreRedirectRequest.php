<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRedirectRequest extends FormRequest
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
            'source_path' => [
                'required',
                'string',
                'max:2048',
                Rule::unique('seo_redirects', 'source_path'),
            ],
            'target_url' => ['required', 'string', 'max:2048'],
            'status_code' => ['required', 'integer', Rule::in([301, 302, 307, 308])],
            'is_regex' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $sourcePath = trim((string) $this->input('source_path'));

        if ($sourcePath !== '' && ! str_starts_with($sourcePath, '/')) {
            $sourcePath = '/'.$sourcePath;
        }

        $this->merge(['source_path' => $sourcePath]);
    }
}
