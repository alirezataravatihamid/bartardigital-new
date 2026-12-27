<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Enums\ContentStatus;
use App\Models\CmsContent;
use App\Models\CmsWorkflow;
use App\Models\CmsWorkflowEvent;
use App\Models\CmsWorkflowState;
use App\Models\CmsWorkflowTransition;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

final readonly class WorkflowService
{
    public function __construct(
        private ConnectionInterface $database,
        private RevisionService $revisions,
    ) {}

    /**
     * @return Collection<int, CmsWorkflow>
     */
    public function all(): Collection
    {
        return CmsWorkflow::query()
            ->with(['states', 'transitions.fromState', 'transitions.toState'])
            ->orderByDesc('is_default')
            ->orderBy('name')
            ->get();
    }

    /**
     * @param array<string, mixed> $data
     */
    public function createWorkflow(array $data): CmsWorkflow
    {
        return $this->database->transaction(function () use ($data): CmsWorkflow {
            if (($data['is_default'] ?? false) === true) {
                CmsWorkflow::query()->update(['is_default' => false]);
            }

            return CmsWorkflow::query()->create($data);
        });
    }

    /**
     * @param array<string, mixed> $data
     */
    public function createState(
        CmsWorkflow $workflow,
        array $data,
    ): CmsWorkflowState {
        return $this->database->transaction(function () use ($workflow, $data): CmsWorkflowState {
            if (($data['is_initial'] ?? false) === true) {
                $workflow->states()->update(['is_initial' => false]);
            }

            return $workflow->states()->create($data);
        });
    }

    /**
     * @param array<string, mixed> $data
     */
    public function createTransition(
        CmsWorkflow $workflow,
        array $data,
    ): CmsWorkflowTransition {
        $stateCount = $workflow->states()
            ->whereIn('id', [$data['from_state_id'], $data['to_state_id']])
            ->count();

        if ($stateCount !== 2) {
            throw ValidationException::withMessages([
                'from_state_id' => 'هر دو وضعیت باید متعلق به گردش‌کار انتخاب‌شده باشند.',
            ]);
        }

        return $workflow->transitions()->create($data);
    }

    public function transition(
        CmsContent $content,
        CmsWorkflowTransition $transition,
        User $user,
        ?string $note = null,
    ): CmsContent {
        return $this->database->transaction(function () use (
            $content,
            $transition,
            $user,
            $note,
        ): CmsContent {
            $content->refresh();
            $transition->loadMissing(['fromState', 'toState']);

            if ($content->workflow_state_id !== $transition->from_state_id) {
                throw ValidationException::withMessages([
                    'transition' => 'این انتقال برای وضعیت فعلی محتوا معتبر نیست.',
                ]);
            }

            if (
                $transition->required_permission !== null
                && ! $user->hasPermission($transition->required_permission)
            ) {
                throw new AuthorizationException('مجوز اجرای این انتقال را ندارید.');
            }

            $this->revisions->capture(
                content: $content,
                userId: $user->id,
                summary: 'پیش از تغییر وضعیت تحریریه',
            );

            $fromStateId = $content->workflow_state_id;
            $status = $this->statusFor($transition->toState);
            $attributes = [
                'workflow_state_id' => $transition->to_state_id,
                'status' => $status->value,
                'lock_version' => $content->lock_version + 1,
            ];

            if ($status === ContentStatus::Published) {
                $attributes['published_at'] = $content->published_at ?? now();
                $attributes['scheduled_for'] = null;
            }

            $content->update($attributes);

            CmsWorkflowEvent::query()->create([
                'content_id' => $content->id,
                'transition_id' => $transition->id,
                'performed_by' => $user->id,
                'from_state_id' => $fromStateId,
                'to_state_id' => $transition->to_state_id,
                'note' => $note,
            ]);

            return $content->fresh([
                'workflowState',
                'author',
                'type',
            ]);
        });
    }

    private function statusFor(CmsWorkflowState $state): ContentStatus
    {
        if ($state->is_published) {
            return ContentStatus::Published;
        }

        return match ($state->key) {
            'draft' => ContentStatus::Draft,
            'scheduled' => ContentStatus::Scheduled,
            default => ContentStatus::PendingReview,
        };
    }
}
