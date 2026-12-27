<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\CmsMenu;
use Illuminate\Validation\Rule;

final class UpdateMenuRequest extends StoreMenuRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $rules = parent::rules();
        /** @var CmsMenu|null $menu */
        $menu = $this->route('menu');
        $rules['location'] = [
            'required',
            'alpha_dash',
            'max:80',
            Rule::unique('cms_menus', 'location')->ignore($menu?->getKey()),
        ];

        return $rules;
    }
}
