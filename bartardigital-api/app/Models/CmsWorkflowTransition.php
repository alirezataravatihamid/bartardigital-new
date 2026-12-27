<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class CmsWorkflowTransition extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'workflow_id',
        'from_state_id',
        'to_state_id',
        'name',
        'required_permission',
    ];

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(CmsWorkflow::class, 'workflow_id');
    }

    public function fromState(): BelongsTo
    {
        return $this->belongsTo(CmsWorkflowState::class, 'from_state_id');
    }

    public function toState(): BelongsTo
    {
        return $this->belongsTo(CmsWorkflowState::class, 'to_state_id');
    }
}
