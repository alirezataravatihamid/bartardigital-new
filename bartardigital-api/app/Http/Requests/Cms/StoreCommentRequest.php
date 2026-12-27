<?php

declare(strict_types=1);

namespace App\Http\Requests\Cms;

use Illuminate\Foundation\Http\FormRequest;

final class StoreCommentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['parent_id' => ['nullable', 'ulid', 'exists:cms_comments,id'], 'author_name' => ['required_without:user_id',
            'nullable', 'string', 'max:150'], 'author_email' => ['required_without:user_id', 'nullable', 'email'], 'author_url' => ['nullable',
            'url'], 'body' => ['required', 'string', 'min:3', 'max:10000']];
    }
}
