<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class CmsContentFieldValue extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'content_id',
        'field_id',
        'value',
    ];

    public function content(): BelongsTo
    {
        return $this->belongsTo(CmsContent::class, 'content_id');
    }

    public function field(): BelongsTo
    {
        return $this->belongsTo(CmsField::class, 'field_id');
    }

    /**
     * @return Attribute<mixed, mixed>
     */
    protected function value(): Attribute
    {
        return Attribute::make(
            get: static fn (?string $value): mixed => $value === null
                ? null
                : json_decode($value, true, flags: JSON_THROW_ON_ERROR),
            set: static fn (mixed $value): string => json_encode(
                $value,
                JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR,
            ),
        );
    }
}
