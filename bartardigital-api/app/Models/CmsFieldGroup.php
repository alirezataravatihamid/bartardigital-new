<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CmsFieldGroup extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'name',
        'key',
        'location_rules',
        'position',
        'is_active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'location_rules' => 'array',
            'position' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function fields(): HasMany
    {
        return $this->hasMany(CmsField::class, 'field_group_id')
            ->orderBy('position');
    }
}
