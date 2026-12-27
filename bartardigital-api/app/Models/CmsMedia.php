<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class CmsMedia extends Model
{
    use HasUlids, SoftDeletes;

    protected $table = 'cms_media';

    /** @var list<string> */
    protected $appends = ['url'];
    protected $fillable = ['folder_id', 'uploaded_by', 'disk', 'path', 'file_name', 'mime_type', 'size', 'width', 'height',
        'title', 'alt_text', 'caption', 'description', 'credit', 'license', 'focal_x', 'focal_y', 'variants'];
    /**
     * @return Attribute<string, never>
     */
    protected function url(): Attribute
    {
        return Attribute::get(
            function (): string { $value = Storage::disk($this->disk)->url($this->path); return Str::startsWith($value, ['http://','https://']) ? $value : url($value); },
        );
    }

    protected function casts(): array
    {
        return ['variants' => 'array', 'focal_x' => 'decimal:4', 'focal_y' => 'decimal:4'];
    }
}
