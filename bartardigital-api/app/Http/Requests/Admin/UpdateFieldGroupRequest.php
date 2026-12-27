<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\CmsFieldGroup;
use Illuminate\Validation\Rule;

final class UpdateFieldGroupRequest extends StoreFieldGroupRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $rules = parent::rules();
        /** @var CmsFieldGroup|null $group */
        $group = $this->route('fieldGroup');
        $rules['key'] = [
            'required',
            'alpha_dash',
            'max:100',
            Rule::unique('cms_field_groups', 'key')->ignore($group?->getKey()),
        ];

        return $rules;
    }
}
