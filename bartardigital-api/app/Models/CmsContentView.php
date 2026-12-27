<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class CmsContentView extends Model
{
    public $timestamps = false;
    protected $table = 'cms_content_views';
    protected $fillable = ['content_id', 'user_id', 'visitor_hash', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'viewed_at'];
    protected function casts(): array { return ['viewed_at' => 'datetime']; }
    public function content(): BelongsTo { return $this->belongsTo(CmsContent::class, 'content_id'); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
