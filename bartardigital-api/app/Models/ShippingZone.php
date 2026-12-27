<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class ShippingZone extends Model
{
    use HasUlids;
    protected $fillable = ['name','provinces','cities','postal_prefixes','is_active','position'];
    protected function casts(): array { return ['provinces'=>'array','cities'=>'array','postal_prefixes'=>'array','is_active'=>'boolean','position'=>'integer']; }
    public function methods(): BelongsToMany { return $this->belongsToMany(ShippingMethod::class, 'shipping_method_zone')->withPivot(['cost','free_above','estimated_days_min','estimated_days_max','same_day','cutoff_time','is_active'])->withTimestamps(); }
    public function slots(): HasMany { return $this->hasMany(DeliverySlot::class); }
    public function matches(?string $province, ?string $city, ?string $postalCode = null): bool
    {
        if (! $this->is_active) return false;
        $normalize = static fn (?string $value): string => mb_strtolower(trim((string) $value));
        $provinceNeedle = $normalize($province); $cityNeedle = $normalize($city);
        $provinces = array_map($normalize, $this->provinces ?? []); $cities = array_map($normalize, $this->cities ?? []);
        if ($cities !== [] && ! in_array($cityNeedle, $cities, true)) return false;
        if ($provinces !== [] && ! in_array($provinceNeedle, $provinces, true)) return false;
        $prefixes = $this->postal_prefixes ?? [];
        if ($prefixes !== [] && $postalCode) return collect($prefixes)->contains(fn ($prefix) => str_starts_with($postalCode, (string) $prefix));
        return true;
    }
}
