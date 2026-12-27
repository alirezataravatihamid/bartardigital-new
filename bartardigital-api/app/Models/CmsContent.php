<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ContentStatus;
use App\Enums\ContentVisibility;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;
use Illuminate\Database\Eloquent\SoftDeletes;

final class CmsContent extends Model
{
    use HasFactory;
    use HasUlids;
    use SoftDeletes;

    protected $table = 'cms_contents';

    /** @var list<string> */
    protected $fillable = [
        'content_type_id',
        'author_id',
        'parent_id',
        'workflow_state_id',
        'featured_media_id',
        'title',
        'slug',
        'excerpt',
        'content',
        'blocks',
        'status',
        'visibility',
        'password',
        'comment_status',
        'template',
        'menu_order',
        'is_sticky',
        'allow_indexing',
        'lock_version',
        'published_at',
        'scheduled_for',
        'expires_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'blocks' => 'array',
            'status' => ContentStatus::class,
            'visibility' => ContentVisibility::class,
            'is_sticky' => 'boolean',
            'allow_indexing' => 'boolean',
            'published_at' => 'datetime',
            'scheduled_for' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function type(): BelongsTo
    {
        return $this->belongsTo(CmsContentType::class, 'content_type_id');
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function workflowState(): BelongsTo
    {
        return $this->belongsTo(CmsWorkflowState::class, 'workflow_state_id');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('menu_order');
    }

    public function featuredMedia(): BelongsTo
    {
        return $this->belongsTo(CmsMedia::class, 'featured_media_id');
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(CmsContentRevision::class, 'content_id')
            ->latest('revision_number');
    }

    public function latestRevision(): HasOne
    {
        return $this->hasOne(CmsContentRevision::class, 'content_id')
            ->ofMany('revision_number', 'max');
    }

    public function autosaves(): HasMany
    {
        return $this->hasMany(CmsContentAutosave::class, 'content_id');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(CmsComment::class, 'content_id');
    }

    public function terms(): BelongsToMany
    {
        return $this->belongsToMany(
            CmsTermTaxonomy::class,
            'cms_content_terms',
            'content_id',
            'term_taxonomy_id',
        )->withPivot('position');
    }

    public function contributors(): BelongsToMany
    {
        return $this->belongsToMany(
            User::class,
            'cms_content_contributors',
            'content_id',
            'user_id',
        )->withPivot(['role', 'position']);
    }

    public function fieldValues(): HasMany
    {
        return $this->hasMany(CmsContentFieldValue::class, 'content_id')
            ->with('field.group');
    }

    public function seo(): MorphOne
    {
        return $this->morphOne(SeoMeta::class, 'seoable');
    }

    public function analyses(): MorphMany
    {
        return $this->morphMany(SeoAnalysis::class, 'analysable');
    }

    public function relatedContents(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'cms_related_contents', 'content_id', 'related_content_id')
            ->withPivot(['relation_type', 'position'])
            ->wherePivot('relation_type', 'related')
            ->orderByPivot('position');
    }

    public function views(): HasMany
    {
        return $this->hasMany(CmsContentView::class, 'content_id');
    }

    public function likes(): HasMany
    {
        return $this->hasMany(CmsContentLike::class, 'content_id');
    }

    public function scopePubliclyVisible(Builder $query): Builder
    {
        return $query
            ->where('status', ContentStatus::Published->value)
            ->where('visibility', ContentVisibility::Public->value)
            ->where(function (Builder $publishedQuery): void {
                $publishedQuery
                    ->whereNull('published_at')
                    ->orWhere('published_at', '<=', now());
            })
            ->where(function (Builder $expiryQuery): void {
                $expiryQuery
                    ->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            });
    }
}
