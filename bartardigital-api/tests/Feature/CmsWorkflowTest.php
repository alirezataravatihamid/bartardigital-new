<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Models\CmsContent;
use App\Models\CmsWorkflow;
use App\Models\CmsWorkflowState;
use App\Models\CmsWorkflowTransition;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

final class CmsWorkflowTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function editor_can_move_content_through_an_allowed_transition(): void
    {
        $user = User::factory()->create();
        $manage = Permission::query()->create([
            'name' => 'Manage content',
            'slug' => 'cms.content.manage',
            'group' => 'cms',
        ]);
        $publish = Permission::query()->create([
            'name' => 'Publish content',
            'slug' => 'cms.content.publish',
            'group' => 'cms',
        ]);
        $user->directPermissions()->attach([$manage->id, $publish->id]);

        $workflow = CmsWorkflow::query()->create([
            'name' => 'Editorial',
            'key' => 'editorial',
            'is_default' => true,
        ]);
        $draft = CmsWorkflowState::query()->create([
            'workflow_id' => $workflow->id,
            'name' => 'Draft',
            'key' => 'draft',
            'is_initial' => true,
            'position' => 1,
        ]);
        $published = CmsWorkflowState::query()->create([
            'workflow_id' => $workflow->id,
            'name' => 'Published',
            'key' => 'published',
            'is_published' => true,
            'position' => 2,
        ]);
        $transition = CmsWorkflowTransition::query()->create([
            'workflow_id' => $workflow->id,
            'from_state_id' => $draft->id,
            'to_state_id' => $published->id,
            'name' => 'Publish',
            'required_permission' => 'cms.content.publish',
        ]);
        $content = CmsContent::factory()->draft()->create([
            'workflow_state_id' => $draft->id,
        ]);

        $this->actingAs($user)
            ->postJson(
                "/api/v1/admin/contents/{$content->id}/transitions/{$transition->id}",
                ['note' => 'Approved by editorial team'],
            )
            ->assertOk()
            ->assertJsonPath('data.status', ContentStatus::Published->value);

        self::assertDatabaseHas('cms_workflow_events', [
            'content_id' => $content->id,
            'transition_id' => $transition->id,
            'performed_by' => $user->id,
        ]);
    }
}
