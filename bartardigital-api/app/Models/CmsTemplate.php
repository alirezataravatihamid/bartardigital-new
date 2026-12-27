<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class CmsTemplate extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'name',
        'key',
        'content_type_id',
        'blocks',
        'settings',
        'is_active',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'blocks' => 'array',
            'settings' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function contentType(): BelongsTo
    {
        return $this->belongsTo(CmsContentType::class, 'content_type_id');
    }
}
