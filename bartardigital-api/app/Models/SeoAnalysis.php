<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class SeoAnalysis extends Model
{
    use HasUlids;

    protected $table = 'seo_analyses';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['checks' => 'array', 'statistics' => 'array', 'recommendations' => 'array'];
    }
}
