<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class CmsContentRevision extends Model
{
    use HasUlids;

    protected $table = 'cms_content_revisions';
    protected $fillable = ['content_id', 'created_by', 'revision_number', 'snapshot', 'change_summary'];
    protected function casts(): array
    {
        return ['snapshot' => 'array'];
    }

    public function content(): BelongsTo
    {
        return $this->belongsTo(CmsContent::class, 'content_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
