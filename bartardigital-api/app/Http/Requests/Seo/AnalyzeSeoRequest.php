<?php

declare(strict_types=1);

namespace App\Http\Requests\Seo;

use Illuminate\Foundation\Http\FormRequest;

final class AnalyzeSeoRequest extends FormRequest
{
    public function authorize(): bool { return (bool) $this->user(); }
    public function rules(): array
    {
        return [
            'content' => ['required', 'array'],
            'seo' => ['required', 'array'],
            'content.title' => ['required', 'string'],
            'content.slug' => ['required', 'string'],
            'content.content' => ['nullable', 'string'],
            'content.excerpt' => ['nullable', 'string'],
            'content.type' => ['nullable', 'string', 'max:50'],
            'seo.meta_title' => ['nullable', 'string'],
            'seo.meta_description' => ['nullable', 'string'],
            'seo.focus_keyphrase' => ['nullable', 'string'],
            'seo.canonical_url' => ['nullable', 'string'],
            'seo.og_title' => ['nullable', 'string'],
            'seo.og_description' => ['nullable', 'string'],
            'seo.schema_type' => ['nullable', 'string'],
        ];
    }
}
