<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

final class CmsContentAutosave extends Model
{
    use HasUlids;

    protected $table = 'cms_content_autosaves';
    protected $fillable = ['content_id', 'user_id', 'snapshot'];
    protected function casts(): array
    {
        return ['snapshot' => 'array'];
    }
}
