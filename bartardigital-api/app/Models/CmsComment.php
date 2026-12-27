<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\CommentStatus;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

final class CmsComment extends Model
{
    use HasUlids, SoftDeletes;

    protected $table = 'cms_comments';
    protected $fillable = ['content_id', 'parent_id', 'user_id', 'author_name', 'author_email', 'author_url', 'author_ip',
        'body', 'status', 'user_agent'];
    protected function casts(): array
    {
        return ['status' => CommentStatus::class];
    }

    public function replies(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function content(): BelongsTo
    {
        return $this->belongsTo(CmsContent::class, 'content_id');
    }
}
