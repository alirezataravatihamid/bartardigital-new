<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

final class StoreWorkflowTransitionRequest extends FormRequest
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
            'from_state_id' => ['required', 'ulid', 'exists:cms_workflow_states,id'],
            'to_state_id' => [
                'required',
                'ulid',
                'different:from_state_id',
                'exists:cms_workflow_states,id',
            ],
            'name' => ['required', 'string', 'max:100'],
            'required_permission' => [
                'nullable',
                'string',
                'max:150',
                'exists:permissions,slug',
            ],
        ];
    }
}
