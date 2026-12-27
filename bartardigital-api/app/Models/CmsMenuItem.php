<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CmsMenuItem extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'menu_id',
        'parent_id',
        'content_id',
        'label',
        'url',
        'target',
        'css_classes',
        'position',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'css_classes' => 'array',
            'position' => 'integer',
        ];
    }

    public function menu(): BelongsTo
    {
        return $this->belongsTo(CmsMenu::class, 'menu_id');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')
            ->with('children')
            ->orderBy('position');
    }

    public function content(): BelongsTo
    {
        return $this->belongsTo(CmsContent::class, 'content_id');
    }
}
