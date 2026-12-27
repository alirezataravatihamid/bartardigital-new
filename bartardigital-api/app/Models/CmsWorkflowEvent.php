<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class CmsWorkflowEvent extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'content_id',
        'transition_id',
        'performed_by',
        'from_state_id',
        'to_state_id',
        'note',
    ];

    public function content(): BelongsTo
    {
        return $this->belongsTo(CmsContent::class, 'content_id');
    }
}
