<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CmsContentType extends Model
{
    use HasUlids;

    protected $fillable = ['name', 'key', 'singular_label', 'plural_label', 'route_prefix', 'is_public', 'is_hierarchical',
        'supports', 'settings'];
    protected function casts(): array
    {
        return ['is_public' => 'boolean', 'is_hierarchical' => 'boolean', 'supports' => 'array', 'settings' => 'array'];
    }

    public function contents(): HasMany
    {
        return $this->hasMany(CmsContent::class, 'content_type_id');
    }
}
