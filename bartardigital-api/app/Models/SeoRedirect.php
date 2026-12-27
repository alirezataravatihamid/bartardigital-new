<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class SeoRedirect extends Model
{
    use HasUlids;

    protected $table = 'seo_redirects';
    protected $fillable = ['source_path', 'target_url', 'status_code', 'is_regex', 'is_active', 'hits', 'last_hit_at',
        'created_by'];
    protected function casts(): array
    {
        return ['is_regex' => 'boolean', 'is_active' => 'boolean', 'last_hit_at' => 'datetime'];
    }
}
