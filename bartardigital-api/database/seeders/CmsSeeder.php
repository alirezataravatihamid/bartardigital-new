<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\CmsContentType;
use App\Models\CmsField;
use App\Models\CmsFieldGroup;
use App\Models\CmsMenu;
use App\Models\CmsMenuItem;
use App\Models\CmsTaxonomy;
use App\Models\CmsWorkflow;
use App\Models\CmsWorkflowState;
use App\Models\CmsWorkflowTransition;
use Illuminate\Database\Seeder;

final class CmsSeeder extends Seeder
{
    public function run(): void
    {
        $this->seedContentTypes();
        $this->seedTaxonomies();
        $states = $this->seedEditorialWorkflow();
        $this->seedWorkflowTransitions($states);
        $this->seedCustomFields();
        $this->seedMenus();
    }

    private function seedContentTypes(): void
    {
        foreach ($this->contentTypes() as $contentType) {
            CmsContentType::query()->updateOrCreate(
                ['key' => $contentType['key']],
                [
                    'name' => $contentType['name'],
                    'singular_label' => $contentType['singular_label'],
                    'plural_label' => $contentType['plural_label'],
                    'route_prefix' => $contentType['route_prefix'],
                    'is_public' => true,
                    'is_hierarchical' => $contentType['is_hierarchical'],
                    'supports' => $contentType['supports'],
                    'settings' => $contentType['settings'] ?? null,
                ],
            );
        }
    }

    private function seedTaxonomies(): void
    {
        foreach ($this->taxonomies() as $taxonomy) {
            CmsTaxonomy::query()->updateOrCreate(
                ['key' => $taxonomy['key']],
                [
                    'name' => $taxonomy['name'],
                    'singular_label' => $taxonomy['singular_label'],
                    'plural_label' => $taxonomy['plural_label'],
                    'is_hierarchical' => $taxonomy['is_hierarchical'],
                    'is_public' => true,
                    'settings' => null,
                ],
            );
        }
    }

    /**
     * @return array<string, CmsWorkflowState>
     */
    private function seedEditorialWorkflow(): array
    {
        $workflow = CmsWorkflow::query()->updateOrCreate(
            ['key' => 'editorial'],
            [
                'name' => 'گردش‌کار تحریریه',
                'is_default' => true,
            ],
        );

        $states = [];

        foreach ($this->workflowStates() as $state) {
            $states[$state['key']] = CmsWorkflowState::query()->updateOrCreate(
                [
                    'workflow_id' => $workflow->id,
                    'key' => $state['key'],
                ],
                [
                    'name' => $state['name'],
                    'color' => $state['color'],
                    'is_initial' => $state['is_initial'],
                    'is_published' => $state['is_published'],
                    'position' => $state['position'],
                ],
            );
        }

        return $states;
    }

    /**
     * @param array<string, CmsWorkflowState> $states
     */
    private function seedWorkflowTransitions(array $states): void
    {
        $workflow = $states['draft']->workflow;
        $definitions = [
            ['draft', 'review', 'ارسال برای بررسی', 'cms.content.manage'],
            ['review', 'draft', 'بازگشت به نویسنده', 'cms.content.manage'],
            ['review', 'approved', 'بررسی محتوا', 'cms.content.publish'],
            ['approved', 'published', 'انتشار محتوا', 'cms.content.publish'],
            ['published', 'draft', 'بازگردانی به پیش‌نویس', 'cms.content.publish'],
        ];

        foreach ($definitions as [$from, $to, $name, $permission]) {
            CmsWorkflowTransition::query()->updateOrCreate(
                [
                    'workflow_id' => $workflow->id,
                    'from_state_id' => $states[$from]->id,
                    'to_state_id' => $states[$to]->id,
                ],
                [
                    'name' => $name,
                    'required_permission' => $permission,
                ],
            );
        }
    }

    private function seedCustomFields(): void
    {
        $group = CmsFieldGroup::query()->updateOrCreate(
            ['key' => 'review-details'],
            [
                'name' => 'مشخصات بررسی تخصصی',
                'location_rules' => [[
                    'parameter' => 'content_type',
                    'operator' => 'equals',
                    'value' => 'review',
                ]],
                'position' => 10,
                'is_active' => true,
            ],
        );

        foreach ([
            ['label' => 'امتیاز نهایی', 'key' => 'final_score', 'type' => 'number', 'position' => 1],
            ['label' => 'نقاط قوت', 'key' => 'pros', 'type' => 'repeater', 'position' => 2],
            ['label' => 'نقاط ضعف', 'key' => 'cons', 'type' => 'repeater', 'position' => 3],
        ] as $field) {
            CmsField::query()->updateOrCreate(
                [
                    'field_group_id' => $group->id,
                    'key' => $field['key'],
                ],
                [
                    ...$field,
                    'is_required' => false,
                    'settings' => $field['type'] === 'number'
                        ? ['min' => 0, 'max' => 10, 'step' => 0.1]
                        : null,
                ],
            );
        }
    }

    private function seedMenus(): void
    {
        $menu = CmsMenu::query()->updateOrCreate(
            ['location' => 'primary'],
            ['name' => 'منوی اصلی'],
        );

        foreach ([
            ['label' => 'فروشگاه', 'url' => '/products', 'position' => 1],
            ['label' => 'پیشنهاد ویژه', 'url' => '/special', 'position' => 2],
            ['label' => 'مجله برتر', 'url' => '/blog', 'position' => 3],
            ['label' => 'تماس با ما', 'url' => '/contact', 'position' => 4],
        ] as $item) {
            CmsMenuItem::query()->updateOrCreate(
                [
                    'menu_id' => $menu->id,
                    'label' => $item['label'],
                ],
                $item,
            );
        }


        $footer = CmsMenu::query()->updateOrCreate(
            ['location' => 'footer'],
            ['name' => 'منوی فوتر'],
        );

        foreach ([
            ['label' => 'فروشگاه', 'url' => '/products', 'position' => 1],
            ['label' => 'مجله', 'url' => '/blog', 'position' => 2],
            ['label' => 'حساب کاربری', 'url' => '/account', 'position' => 3],
            ['label' => 'تماس با ما', 'url' => '/contact', 'position' => 4],
        ] as $item) {
            CmsMenuItem::query()->updateOrCreate(
                [
                    'menu_id' => $footer->id,
                    'label' => $item['label'],
                ],
                $item,
            );
        }
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function contentTypes(): array
    {
        return [
            [
                'key' => 'post',
                'name' => 'نوشته',
                'singular_label' => 'نوشته',
                'plural_label' => 'نوشته‌ها',
                'route_prefix' => 'blog',
                'is_hierarchical' => false,
                'supports' => [
                    'title',
                    'editor',
                    'excerpt',
                    'thumbnail',
                    'comments',
                    'revisions',
                    'author',
                    'custom-fields',
                ],
            ],
            [
                'key' => 'page',
                'name' => 'برگه',
                'singular_label' => 'برگه',
                'plural_label' => 'برگه‌ها',
                'route_prefix' => 'pages',
                'is_hierarchical' => true,
                'supports' => [
                    'title',
                    'editor',
                    'thumbnail',
                    'revisions',
                    'page-attributes',
                    'custom-fields',
                ],
            ],
            [
                'key' => 'buying-guide',
                'name' => 'راهنمای خرید',
                'singular_label' => 'راهنمای خرید',
                'plural_label' => 'راهنماهای خرید',
                'route_prefix' => 'guides',
                'is_hierarchical' => false,
                'supports' => [
                    'title',
                    'editor',
                    'excerpt',
                    'thumbnail',
                    'comments',
                    'revisions',
                    'schema',
                ],
            ],
            [
                'key' => 'review',
                'name' => 'بررسی تخصصی',
                'singular_label' => 'بررسی',
                'plural_label' => 'بررسی‌ها',
                'route_prefix' => 'reviews',
                'is_hierarchical' => false,
                'supports' => [
                    'title',
                    'editor',
                    'excerpt',
                    'thumbnail',
                    'comments',
                    'revisions',
                    'rating',
                    'pros-cons',
                ],
            ],
            [
                'key' => 'news',
                'name' => 'خبر',
                'singular_label' => 'خبر',
                'plural_label' => 'اخبار',
                'route_prefix' => 'news',
                'is_hierarchical' => false,
                'supports' => [
                    'title',
                    'editor',
                    'excerpt',
                    'thumbnail',
                    'comments',
                    'revisions',
                ],
            ],
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function taxonomies(): array
    {
        return [
            [
                'key' => 'category',
                'name' => 'دسته‌بندی',
                'singular_label' => 'دسته',
                'plural_label' => 'دسته‌ها',
                'is_hierarchical' => true,
            ],
            [
                'key' => 'tag',
                'name' => 'برچسب',
                'singular_label' => 'برچسب',
                'plural_label' => 'برچسب‌ها',
                'is_hierarchical' => false,
            ],
            [
                'key' => 'topic',
                'name' => 'موضوع',
                'singular_label' => 'موضوع',
                'plural_label' => 'موضوعات',
                'is_hierarchical' => true,
            ],
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function workflowStates(): array
    {
        return [
            [
                'key' => 'draft',
                'name' => 'پیش‌نویس',
                'color' => '#64748b',
                'is_initial' => true,
                'is_published' => false,
                'position' => 1,
            ],
            [
                'key' => 'review',
                'name' => 'در انتظار بررسی',
                'color' => '#f59e0b',
                'is_initial' => false,
                'is_published' => false,
                'position' => 2,
            ],
            [
                'key' => 'approved',
                'name' => 'بررسی‌شده',
                'color' => '#0ea5e9',
                'is_initial' => false,
                'is_published' => false,
                'position' => 3,
            ],
            [
                'key' => 'published',
                'name' => 'منتشرشده',
                'color' => '#22c55e',
                'is_initial' => false,
                'is_published' => true,
                'position' => 4,
            ],
        ];
    }

}
