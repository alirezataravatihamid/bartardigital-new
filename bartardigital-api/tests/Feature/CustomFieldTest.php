<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\CmsFieldGroup;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

final class CustomFieldTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function authorized_user_can_create_a_custom_field(): void
    {
        $user = User::factory()->create();
        $permission = Permission::query()->create([
            'name' => 'Manage custom fields',
            'slug' => 'cms.custom_fields.manage',
            'group' => 'cms',
        ]);
        $user->directPermissions()->attach($permission);

        $group = CmsFieldGroup::query()->create([
            'name' => 'Review details',
            'key' => 'review-details',
            'location_rules' => [[
                'parameter' => 'content_type',
                'operator' => 'equals',
                'value' => 'review',
            ]],
        ]);

        $this->actingAs($user)
            ->postJson("/api/v1/admin/custom-fields/groups/{$group->id}/fields", [
                'label' => 'Rating',
                'key' => 'rating',
                'type' => 'number',
                'is_required' => true,
                'settings' => ['min' => 0, 'max' => 10],
            ])
            ->assertCreated();

        self::assertDatabaseHas('cms_fields', [
            'field_group_id' => $group->id,
            'key' => 'rating',
        ]);
    }
}
