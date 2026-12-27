<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\OrderItem;
use App\Models\Seller;
use App\Models\SellerSettlement;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class SellerSettlementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = SellerSettlement::query()->with('seller:id,name,slug,commission_rate')->latest();
        if ($request->filled('seller_id')) $query->where('seller_id', $request->string('seller_id'));
        if ($request->filled('status')) $query->where('status', $request->string('status'));
        if ($request->filled('q')) {
            $term = trim((string) $request->string('q'));
            $query->where(fn (Builder $builder) => $builder->where('reference', 'like', "%{$term}%")
                ->orWhereHas('seller', fn (Builder $seller) => $seller->where('name', 'like', "%{$term}%")));
        }
        return response()->json($query->paginate(50)->withQueryString());
    }

    public function preview(Seller $seller): JsonResponse
    {
        return response()->json(['data' => $this->financials($seller)]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'seller_id' => ['required', 'string', 'exists:sellers,id'],
            'gross_amount' => ['required', 'integer', 'min:1'],
            'adjustment_amount' => ['nullable', 'integer'],
            'period_from' => ['nullable', 'date'],
            'period_to' => ['nullable', 'date', 'after_or_equal:period_from'],
            'due_at' => ['nullable', 'date'],
            'note' => ['nullable', 'string', 'max:3000'],
        ]);

        $row = DB::transaction(function () use ($data): SellerSettlement {
            $seller = Seller::query()->lockForUpdate()->findOrFail($data['seller_id']);
            $financials = $this->financials($seller);
            $gross = (int) $data['gross_amount'];
            if ($gross > $financials['available_gross']) {
                throw ValidationException::withMessages(['gross_amount' => 'مبلغ ناخالص انتخاب‌شده از مانده قابل تسویه بیشتر است.']);
            }
            $commission = (int) round($gross * ((float) $seller->commission_rate) / 100);
            $adjustment = (int) ($data['adjustment_amount'] ?? 0);
            $net = $gross - $commission + $adjustment;
            if ($net < 0) throw ValidationException::withMessages(['adjustment_amount' => 'تعدیل واردشده مبلغ خالص را منفی می‌کند.']);

            return SellerSettlement::query()->create([
                'seller_id' => $seller->id,
                'reference' => $this->nextReference(),
                'period_from' => $data['period_from'] ?? null,
                'period_to' => $data['period_to'] ?? null,
                'gross_amount' => $gross,
                'commission_amount' => $commission,
                'adjustment_amount' => $adjustment,
                'net_amount' => $net,
                'status' => 'pending',
                'due_at' => $data['due_at'] ?? null,
                'note' => $data['note'] ?? null,
            ]);
        });

        return response()->json(['message' => 'دوره تسویه برای فروشنده ایجاد شد.', 'data' => $row->load('seller:id,name,slug,commission_rate')], 201);
    }

    public function update(Request $request, SellerSettlement $sellerSettlement): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'paid', 'cancelled'])],
            'due_at' => ['nullable', 'date'],
            'note' => ['nullable', 'string', 'max:3000'],
        ]);
        if ($sellerSettlement->status === 'paid') {
            throw ValidationException::withMessages(['status' => 'تسویه پرداخت‌شده قابل تغییر نیست.']);
        }
        $allowed = match ($sellerSettlement->status) {
            'pending' => ['approved', 'cancelled'],
            'approved' => ['paid', 'cancelled'],
            default => [],
        };
        if (! in_array($data['status'], $allowed, true)) {
            throw ValidationException::withMessages(['status' => 'این تغییر وضعیت برای تسویه فعلی مجاز نیست.']);
        }
        $sellerSettlement->update([
            'status' => $data['status'],
            'due_at' => $data['due_at'] ?? $sellerSettlement->due_at,
            'note' => array_key_exists('note', $data) ? $data['note'] : $sellerSettlement->note,
            'paid_at' => $data['status'] === 'paid' ? now() : null,
        ]);
        return response()->json(['message' => 'وضعیت تسویه بروزرسانی شد.', 'data' => $sellerSettlement->fresh()->load('seller:id,name,slug,commission_rate')]);
    }

    private function financials(Seller $seller): array
    {
        $refundedItemIds = \App\Models\SellerReturnRequest::query()->where('seller_id', $seller->id)->where('status', 'refunded')->select('order_item_id');
        $completedGross = (int) OrderItem::query()->where('seller_id', $seller->id)
            ->whereNotIn('id', $refundedItemIds)
            ->whereHas('order', fn (Builder $query) => $query->where('payment_status', 'paid')->where('status', 'completed'))
            ->sum('line_total');
        $reservedGross = (int) SellerSettlement::query()->where('seller_id', $seller->id)
            ->whereIn('status', ['pending', 'approved', 'paid'])->sum('gross_amount');
        $availableGross = max(0, $completedGross - $reservedGross);
        $commissionRate = (float) $seller->commission_rate;
        $availableCommission = (int) round($availableGross * $commissionRate / 100);

        return [
            'seller_id' => $seller->id,
            'seller_name' => $seller->name,
            'commission_rate' => $commissionRate,
            'completed_gross' => $completedGross,
            'reserved_gross' => $reservedGross,
            'available_gross' => $availableGross,
            'estimated_commission' => $availableCommission,
            'available_net' => max(0, $availableGross - $availableCommission),
        ];
    }

    private function nextReference(): string
    {
        do {
            $reference = 'STL-'.now()->format('ymd').'-'.strtoupper(bin2hex(random_bytes(3)));
        } while (SellerSettlement::query()->where('reference', $reference)->exists());
        return $reference;
    }
}
