<?php

declare(strict_types=1);

namespace App\Http\Requests\Cms;

use App\Models\CmsContent;
use Illuminate\Validation\Rule;

final class UpdateContentRequest extends StoreContentRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $rules = parent::rules();

        /** @var CmsContent|null $content */
        $content = $this->route('content');

        $rules['slug'] = [
            'required',
            'string',
            'max:320',
            Rule::unique('cms_contents')
                ->where('content_type_id', $this->input('content_type_id'))
                ->ignore($content?->getKey()),
        ];
        $rules['parent_id'][] = Rule::notIn([$content?->getKey()]);
        $rules['lock_version'] = [
            'required',
            'integer',
            'min:1',
        ];

        return $rules;
    }
}
