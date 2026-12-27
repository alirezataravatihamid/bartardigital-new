<?php

declare(strict_types=1);

namespace App\Http\Requests\Ai;

use Illuminate\Foundation\Http\FormRequest;

final class ReviewContentRequest extends FormRequest
{
    public function authorize(): bool { return (bool) $this->user(); }
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:500'],
            'content' => ['nullable', 'string', 'max:1000000'],
            'content_type' => ['nullable', 'string', 'max:80'],
            'focus_keyphrase' => ['nullable', 'string', 'max:255'],
            'audience' => ['nullable', 'string', 'max:255'],
            'tone' => ['nullable', 'string', 'max:100'],
        ];
    }
}
