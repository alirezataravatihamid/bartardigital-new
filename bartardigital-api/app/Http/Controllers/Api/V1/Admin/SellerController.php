<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Seller;
use App\Models\User;
use App\Services\SlugService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

final class SellerController extends Controller
{
    public function __construct(private SlugService $slugs)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Seller::query()->withCount(['users', 'offers'])->latest();
        if ($request->filled('q')) {
            $term = trim((string) $request->string('q'));
            $query->where(fn ($builder) => $builder
                ->where('name', 'like', "%{$term}%")
                ->orWhere('mobile', 'like', "%{$term}%")
                ->orWhere('email', 'like', "%{$term}%"));
        }

        return response()->json($query->paginate(30));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->data($request);
        $owner = Arr::only($data, ['owner_name', 'owner_email', 'owner_mobile', 'owner_password']);
        $sellerData = Arr::except($data, ['owner_name', 'owner_email', 'owner_mobile', 'owner_password']);
        $sellerData['slug'] = $this->unique($sellerData['slug'] ?? $sellerData['name']);

        $seller = DB::transaction(function () use ($sellerData, $owner): Seller {
            $seller = Seller::query()->create($sellerData);
            if (! empty($owner['owner_email']) || ! empty($owner['owner_mobile'])) {
                $user = User::query()->updateOrCreate(
                    ! empty($owner['owner_email']) ? ['email' => $owner['owner_email']] : ['mobile' => $owner['owner_mobile']],
                    [
                        'name' => $owner['owner_name'] ?: $seller->name,
                        'email' => $owner['owner_email'] ?: 'seller-'.$seller->id.'@bartardigital.local',
                        'mobile' => $owner['owner_mobile'] ?: null,
                        'password' => $owner['owner_password'],
                        'is_active' => true,
                    ],
                );
                $seller->users()->syncWithoutDetaching([$user->id => ['title' => 'مالک فروشگاه', 'is_owner' => true]]);
                $role = Role::query()->where('slug', 'seller-owner')->first();
                if ($role) {
                    $user->roles()->syncWithoutDetaching([$role->id]);
                }
            }

            return $seller;
        });

        return response()->json(['data' => $seller->loadCount(['users', 'offers'])], 201);
    }

    public function update(Request $request, Seller $seller): JsonResponse
    {
        $data = $this->data($request, true, $seller);
        $sellerData = Arr::except($data, ['owner_name', 'owner_email', 'owner_mobile', 'owner_password']);
        if (isset($sellerData['slug'])) {
            $sellerData['slug'] = $this->unique($sellerData['slug'], $seller->id);
        }
        $seller->update($sellerData);

        return response()->json(['data' => $seller->fresh()->loadCount(['users', 'offers'])]);
    }

    public function destroy(Seller $seller): JsonResponse
    {
        abort_if($seller->offers()->exists(), 422, 'فروشنده دارای پیشنهاد فروش است.');
        $seller->delete();

        return response()->json(['message' => 'فروشنده حذف شد.']);
    }

    /** @return array<string, mixed> */
    private function data(Request $request, bool $updating = false, ?Seller $seller = null): array
    {
        return $request->validate([
            'name' => [$updating ? 'sometimes' : 'required', 'string', 'max:160'],
            'slug' => ['nullable', 'string', 'max:160'],
            'legal_name' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email'],
            'mobile' => ['nullable', 'string', 'max:30'],
            'logo_path' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'address' => ['nullable', 'array'],
            'status' => ['sometimes', Rule::in(['pending', 'active', 'suspended'])],
            'commission_rate' => ['sometimes', 'numeric', 'between:0,100'],
            'owner_name' => [$updating ? 'sometimes' : 'nullable', 'string', 'max:150'],
            'owner_email' => [$updating ? 'sometimes' : 'nullable', 'nullable', 'email', 'max:190', Rule::unique('users', 'email')],
            'owner_mobile' => [$updating ? 'sometimes' : 'nullable', 'nullable', 'string', 'max:20', Rule::unique('users', 'mobile')],
            'owner_password' => [$updating ? 'sometimes' : 'required_with:owner_email,owner_mobile', 'nullable', 'string', 'min:8', 'max:100'],
        ]);
    }

    private function unique(string $value, ?string $ignore = null): string
    {
        $base = $this->slugs->normalize($value);
        $slug = $base;
        $index = 2;
        while (Seller::query()->when($ignore, fn ($query) => $query->whereKeyNot($ignore))->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$index++;
        }

        return $slug;
    }
}
