<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CmsWorkflow extends Model
{
    use HasUlids;

    /** @var list<string> */
    protected $fillable = [
        'name',
        'key',
        'is_default',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
        ];
    }

    public function states(): HasMany
    {
        return $this->hasMany(CmsWorkflowState::class, 'workflow_id')
            ->orderBy('position');
    }

    public function transitions(): HasMany
    {
        return $this->hasMany(CmsWorkflowTransition::class, 'workflow_id');
    }
}
