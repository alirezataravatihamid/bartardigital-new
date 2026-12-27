<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\CmsTemplate;
use Illuminate\Validation\Rule;

final class UpdateTemplateRequest extends StoreTemplateRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $rules = parent::rules();
        /** @var CmsTemplate|null $template */
        $template = $this->route('template');
        $rules['key'] = [
            'required',
            'alpha_dash',
            'max:100',
            Rule::unique('cms_templates', 'key')->ignore($template?->getKey()),
        ];

        return $rules;
    }
}
