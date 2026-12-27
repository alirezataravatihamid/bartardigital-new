<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class AdminProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $offers = $this->variants->flatMap(fn ($variant) => $variant->offers);
        $inventory = $offers->flatMap(fn ($offer) => $offer->inventories);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'sku' => $this->sku,
            'status' => $this->status,
            'category' => $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'brand' => $this->brand ? ['id' => $this->brand->id, 'name' => $this->brand->name] : null,
            'price' => $offers->min('price'),
            'stock' => $inventory->sum(fn ($row) => (int) $row->quantity - (int) $row->reserved_quantity),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
