<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Data\Cms\ContentData;
use App\Enums\ContentStatus;
use App\Models\CmsContent;
use App\Models\User;
use App\Services\Seo\SeoAnalyzer;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Validation\ValidationException;

final readonly class ContentService
{
    public function __construct(
        private ConnectionInterface $database,
        private RevisionService $revisions,
        private SeoAnalyzer $seoAnalyzer,
    ) {}

    public function create(ContentData $data, User $author): CmsContent
    {
        $this->ensureUserMayPublish($data, $author);

        return $this->database->transaction(function () use ($data, $author): CmsContent {
            $content = CmsContent::query()->create(
                $data->contentAttributes($author->id),
            );

            $content->terms()->sync($data->termTaxonomyIds);
            $this->syncSeo($content, $data->seo);
            $this->syncCustomFields($content, $data->customFields);
            $this->revisions->capture($content, $author->id, 'ایجاد محتوا');

            return $content->load($this->defaultRelations());
        });
    }

    public function update(CmsContent $content, ContentData $data, User $editor): CmsContent
    {
        $this->ensureUserMayPublish($data, $editor);

        return $this->database->transaction(function () use ($content, $data, $editor): CmsContent {
            $this->ensureVersionIsCurrent($content, $data->lockVersion);
            $this->revisions->capture($content, $editor->id, 'پیش از ویرایش');

            $attributes = $data->contentAttributes($content->author_id);
            unset($attributes['author_id']);
            $attributes['lock_version'] = $content->lock_version + 1;

            $content->update($attributes);
            $content->terms()->sync($data->termTaxonomyIds);
            $this->syncSeo($content, $data->seo);
            $this->syncCustomFields($content, $data->customFields);

            return $content->fresh($this->defaultRelations());
        });
    }

    public function restoreRevision(
        CmsContent $content,
        int $revisionNumber,
        string $userId,
    ): CmsContent {
        return $this->database->transaction(function () use ($content, $revisionNumber, $userId): CmsContent {
            $revision = $content->revisions()
                ->where('revision_number', $revisionNumber)
                ->firstOrFail();

            $this->revisions->capture($content, $userId, 'پیش از بازیابی بازبینی');

            $snapshot = $revision->snapshot;
            unset(
                $snapshot['id'],
                $snapshot['created_at'],
                $snapshot['updated_at'],
                $snapshot['deleted_at'],
            );
            $snapshot['lock_version'] = $content->lock_version + 1;

            $content->update($snapshot);

            return $content->fresh($this->defaultRelations());
        });
    }

    private function ensureUserMayPublish(ContentData $data, User $user): void
    {
        $requiresPublishPermission = in_array(
            $data->status,
            [ContentStatus::Published, ContentStatus::Scheduled],
            true,
        );

        if ($requiresPublishPermission && ! $user->hasPermission('cms.content.publish')) {
            throw new AuthorizationException('مجوز انتشار یا زمان‌بندی محتوا را ندارید.');
        }
    }

    private function ensureVersionIsCurrent(CmsContent $content, ?int $lockVersion): void
    {
        if ($lockVersion === null || $content->lock_version === $lockVersion) {
            return;
        }

        throw ValidationException::withMessages([
            'lock_version' => 'این محتوا توسط کاربر دیگری تغییر کرده است. صفحه را تازه‌سازی کنید.',
        ]);
    }

    /**
     * @param list<array{field_id: string, value: mixed}>|null $customFields
     */
    private function syncCustomFields(
        CmsContent $content,
        ?array $customFields,
    ): void {
        if ($customFields === null) {
            return;
        }

        $fieldIds = [];

        foreach ($customFields as $item) {
            $fieldIds[] = $item['field_id'];
            $content->fieldValues()->updateOrCreate(
                ['field_id' => $item['field_id']],
                ['value' => $item['value']],
            );
        }

        $content->fieldValues()
            ->when($fieldIds !== [], fn ($query) => $query->whereNotIn('field_id', $fieldIds))
            ->when($fieldIds === [], fn ($query) => $query)
            ->delete();
    }

    /**
     * @param array<string, mixed> $seo
     */
    private function syncSeo(CmsContent $content, array $seo): void
    {
        if ($seo === []) {
            return;
        }

        $content->seo()->updateOrCreate([], $seo);

        $content->analyses()->create(
            $this->seoAnalyzer->analyze($content->toArray(), $seo),
        );
    }

    /**
     * @return list<string>
     */
    private function defaultRelations(): array
    {
        return [
            'type',
            'author',
            'terms.term',
            'seo',
            'featuredMedia',
            'fieldValues.field.group',
        ];
    }
}
