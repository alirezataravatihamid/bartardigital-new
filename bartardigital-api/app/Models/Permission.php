<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

final class Permission extends Model
{
    use HasUlids;

    protected $fillable = ['name', 'slug', 'group', 'description'];
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class);
    }
}
