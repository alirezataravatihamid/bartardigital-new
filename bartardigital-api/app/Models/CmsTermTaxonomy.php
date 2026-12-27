<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CmsTermTaxonomy extends Model
{
    use HasUlids;

    protected $table = 'cms_term_taxonomy';
    protected $fillable = ['taxonomy_id', 'term_id', 'parent_id', 'content_count'];
    public function taxonomy(): BelongsTo
    {
        return $this->belongsTo(CmsTaxonomy::class);
    }

    public function term(): BelongsTo
    {
        return $this->belongsTo(CmsTerm::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }
}
