<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class CmsWorkflowState extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'workflow_id',
        'name',
        'key',
        'color',
        'is_initial',
        'is_published',
        'position',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_initial' => 'boolean',
            'is_published' => 'boolean',
            'position' => 'integer',
        ];
    }

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(CmsWorkflow::class, 'workflow_id');
    }
}
