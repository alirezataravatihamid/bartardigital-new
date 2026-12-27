<?php

declare(strict_types=1);

namespace App\Services\Operations;

use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\SellerOffer;
use App\Models\Warehouse;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

final class InventoryService
{
    public function adjust(SellerOffer $offer, Warehouse $warehouse, int $quantity, ?User $actor = null, ?string $reason = null, ?string $reference = null): Inventory
    {
        if ($quantity < 0) throw new InvalidArgumentException('موجودی نمی‌تواند منفی باشد.');

        return DB::transaction(function () use ($offer, $warehouse, $quantity, $actor, $reason, $reference): Inventory {
            $inventory = Inventory::query()->lockForUpdate()->firstOrCreate(
                ['offer_id' => $offer->id, 'warehouse_id' => $warehouse->id],
                ['quantity' => 0, 'reserved_quantity' => 0, 'low_stock_threshold' => 0],
            );

            if ($quantity < (int) $inventory->reserved_quantity) {
                throw new InvalidArgumentException('موجودی نهایی نمی‌تواند از تعداد رزروشده کمتر باشد.');
            }

            $before = (int) $inventory->quantity;
            $inventory->quantity = $quantity;
            $inventory->save();

            InventoryMovement::query()->create([
                'offer_id' => $offer->id,
                'warehouse_id' => $warehouse->id,
                'actor_id' => $actor?->id,
                'type' => $quantity >= $before ? 'adjust_in' : 'adjust_out',
                'quantity_delta' => $quantity - $before,
                'quantity_after' => $quantity,
                'reason' => $reason,
                'reference' => $reference,
            ]);

            $available = (int) $offer->inventories()->get()->sum(fn (Inventory $item): int => $item->availableQuantity());
            $offer->update(['status' => $available > 0 ? 'active' : 'out_of_stock']);

            return $inventory->fresh();
        });
    }
}
