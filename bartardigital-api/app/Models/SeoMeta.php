<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

final class SeoMeta extends Model
{
    use HasUlids;

    protected $table = 'seo_meta';

    /** @var list<string> */
    protected $guarded = [];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'robots_index' => 'boolean',
            'robots_follow' => 'boolean',
            'robots_noarchive' => 'boolean',
            'robots_nosnippet' => 'boolean',
            'robots_noimageindex' => 'boolean',
            'keyphrase_synonyms' => 'array',
            'is_cornerstone' => 'boolean',
            'schema_json' => 'array',
            'exclude_from_sitemap' => 'boolean',
            'sitemap_priority' => 'decimal:1',
        ];
    }

    public function seoable(): MorphTo
    {
        return $this->morphTo();
    }
}
