<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

final class UpdateAppVersionRequest extends FormRequest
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
            'latest_version' => ['sometimes', 'required', 'string', 'max:30'],
            'minimum_version' => ['sometimes', 'required', 'string', 'max:30'],
            'force_update' => ['sometimes', 'boolean'],
            'maintenance' => ['sometimes', 'boolean'],
            'store_url' => ['nullable', 'url', 'max:2048'],
            'message' => ['nullable', 'string', 'max:500'],
            'metadata' => ['nullable', 'array'],
        ];
    }
}
