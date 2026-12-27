<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CmsTaxonomy extends Model
{
    use HasUlids;

    protected $table = 'cms_taxonomies';
    protected $fillable = ['name', 'key', 'singular_label', 'plural_label', 'is_hierarchical', 'is_public', 'settings'];
    protected function casts(): array
    {
        return ['is_hierarchical' => 'boolean', 'is_public' => 'boolean', 'settings' => 'array'];
    }

    public function terms(): HasMany
    {
        return $this->hasMany(CmsTermTaxonomy::class, 'taxonomy_id');
    }
}
