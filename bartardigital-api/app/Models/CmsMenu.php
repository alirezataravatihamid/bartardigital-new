<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CmsMenu extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = ['name', 'location'];

    public function items(): HasMany
    {
        return $this->hasMany(CmsMenuItem::class, 'menu_id')
            ->whereNull('parent_id')
            ->orderBy('position');
    }

    public function allItems(): HasMany
    {
        return $this->hasMany(CmsMenuItem::class, 'menu_id')
            ->orderBy('position');
    }
}
