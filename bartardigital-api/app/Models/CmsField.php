<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CmsField extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'field_group_id',
        'label',
        'key',
        'type',
        'instructions',
        'is_required',
        'settings',
        'position',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_required' => 'boolean',
            'settings' => 'array',
            'position' => 'integer',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(CmsFieldGroup::class, 'field_group_id');
    }

    public function values(): HasMany
    {
        return $this->hasMany(CmsContentFieldValue::class, 'field_id');
    }
}
