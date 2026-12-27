<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

final class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        $product = $this->route('product');
        $id = is_object($product) ? $product->getKey() : $product;
        return ProductRequestRules::rules($this, is_string($id) ? $id : null);
    }
}
