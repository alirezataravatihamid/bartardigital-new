<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class Setting extends Model
{
    use HasUlids;

    protected $fillable = ['group', 'key', 'value', 'is_public'];
    protected function casts(): array
    {
        return ['value' => 'json', 'is_public' => 'boolean'];
    }
}
