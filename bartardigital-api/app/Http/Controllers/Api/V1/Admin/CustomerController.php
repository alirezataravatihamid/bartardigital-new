<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query()
            ->where(function ($builder): void {
                $builder
                    ->whereHas('roles', fn ($roleQuery) => $roleQuery->where('slug', 'customer'))
                    ->orWhereHas('orders');
            })
            ->withCount('orders')
            ->withSum([
                'orders as total_spent' => fn ($orderQuery) => $orderQuery->where('payment_status', 'paid'),
            ], 'grand_total')
            ->latest();

        if ($request->filled('q')) {
            $search = trim((string) $request->string('q'));
            $query->where(fn ($builder) => $builder
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->orWhere('mobile', 'like', "%{$search}%"));
        }

        if ($request->filled('status')) {
            $query->where('is_active', $request->string('status')->toString() === 'active');
        }

        $customers = $query->paginate(min(max($request->integer('per_page', 30), 1), 100));
        $customers->through(fn (User $user): array => $this->serialize($user));

        return response()->json($customers);
    }

    public function show(User $customer): JsonResponse
    {
        $customer->load([
            'addresses',
            'orders' => fn ($query) => $query->withCount('items')->latest()->limit(20),
            'wallet',
        ])->loadCount('orders')->loadSum([
            'orders as total_spent' => fn ($query) => $query->where('payment_status', 'paid'),
        ], 'grand_total');

        return response()->json([
            'data' => [
                ...$this->serialize($customer),
                'addresses' => $customer->addresses,
                'orders' => $customer->orders,
                'wallet' => $customer->wallet ? ['balance'=>(int)$customer->wallet->balance,'blocked_balance'=>(int)$customer->wallet->blocked_balance,'status'=>$customer->wallet->status] : ['balance'=>0,'blocked_balance'=>0,'status'=>'active'],
            ],
        ]);
    }

    public function update(Request $request, User $customer): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:150'],
            'email' => ['sometimes', 'nullable', 'email', 'max:190', 'unique:users,email,'.$customer->id],
            'mobile' => ['sometimes', 'nullable', 'string', 'max:30', 'unique:users,mobile,'.$customer->id],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $customer->update($data);

        return response()->json(['data' => $this->serialize($customer->fresh())]);
    }

    /** @return array<string, mixed> */
    private function serialize(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'mobile' => $user->mobile,
            'avatar_path' => $user->avatar_path,
            'is_active' => $user->is_active,
            'orders_count' => (int) ($user->orders_count ?? 0),
            'total_spent' => (float) ($user->total_spent ?? 0),
            'created_at' => $user->created_at?->toIso8601String(),
        ];
    }
}
