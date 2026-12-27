<?php

declare(strict_types=1);

namespace App\Http\Requests\Notification;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class RegisterDeviceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user();
    }

    public function rules(): array
    {
        return ['platform' => ['required', Rule::in(['web', 'android', 'ios'])], 'app_name' => ['required', Rule::in(['storefront',
            'admin', 'seller'])], 'token' => ['required', 'string', 'max:4096'], 'device_name' => ['nullable', 'string',
            'max:150']];
    }
}
