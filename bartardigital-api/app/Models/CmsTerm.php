<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class CmsTerm extends Model
{
    use HasUlids;

    protected $table = 'cms_terms';
    protected $fillable = ['name', 'slug', 'description'];
    public function taxonomies(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(CmsTermTaxonomy::class, 'term_id');
    }
}
