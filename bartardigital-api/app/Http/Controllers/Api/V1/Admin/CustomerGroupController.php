<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\CustomerGroup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class CustomerGroupController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => CustomerGroup::query()->withCount('users')->with('users:id')->orderBy('name')->get()->map(fn (CustomerGroup $group) => [...$group->toArray(), 'user_ids' => $group->users->pluck('id')->values()->all()])]);
    }

    public function store(Request $request): JsonResponse
    {
        $group = CustomerGroup::query()->create($this->data($request));
        $group->users()->sync($request->input('user_ids', []));
        return response()->json(['data' => $group->fresh()->loadCount('users')], 201);
    }

    public function update(Request $request, CustomerGroup $customerGroup): JsonResponse
    {
        $customerGroup->update($this->data($request, true, $customerGroup));
        if ($request->has('user_ids')) $customerGroup->users()->sync($request->input('user_ids', []));
        return response()->json(['data' => $customerGroup->fresh()->loadCount('users')]);
    }

    public function destroy(CustomerGroup $customerGroup): JsonResponse
    {
        $customerGroup->delete();
        return response()->json(['message' => 'گروه مشتری حذف شد.']);
    }

    private function data(Request $request, bool $updating = false, ?CustomerGroup $group = null): array
    {
        $data = $request->validate([
            'name' => [$updating ? 'sometimes' : 'required', 'string', 'max:160'],
            'slug' => ['nullable', 'string', 'max:180', Rule::unique('customer_groups', 'slug')->ignore($group?->id)],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['sometimes', 'boolean'],
            'user_ids' => ['sometimes', 'array'],
            'user_ids.*' => ['string', 'exists:users,id'],
        ]);
        if (array_key_exists('name', $data) && empty($data['slug'])) $data['slug'] = Str::slug($data['name']).'-'.Str::lower(Str::random(5));
        unset($data['user_ids']);
        return $data;
    }
}
