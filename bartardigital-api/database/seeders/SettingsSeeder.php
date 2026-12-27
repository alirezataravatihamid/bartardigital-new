<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

final class SettingsSeeder extends Seeder
{
    public function run(): void
    {
        foreach ($this->settings() as $setting) {
            Setting::query()->updateOrCreate(
                ['key' => $setting['key']],
                [
                    'group' => $setting['group'],
                    'value' => $setting['value'],
                    'is_public' => $setting['is_public'],
                ],
            );
        }
    }

    /**
     * @return list<array{group: string, key: string, value: mixed, is_public: bool}>
     */
    private function settings(): array
    {
        return [
            [
                'group' => 'general',
                'key' => 'site.name',
                'value' => 'برتر دیجیتال',
                'is_public' => true,
            ],
            [
                'group' => 'general',
                'key' => 'site.description',
                'value' => 'فروشگاه تخصصی موبایل و کالای دیجیتال',
                'is_public' => true,
            ],
            [
                'group' => 'general',
                'key' => 'site.locale',
                'value' => 'fa_IR',
                'is_public' => true,
            ],
            [
                'group' => 'general',
                'key' => 'site.timezone',
                'value' => 'Asia/Tehran',
                'is_public' => true,
            ],
            [
                'group' => 'seo',
                'key' => 'seo.title_separator',
                'value' => '|',
                'is_public' => true,
            ],
            [
                'group' => 'seo',
                'key' => 'seo.default_title_template',
                'value' => '%title% %separator% %sitename%',
                'is_public' => false,
            ],
            [
                'group' => 'seo',
                'key' => 'seo.default_description',
                'value' => 'خرید موبایل و کالای دیجیتال از برتر دیجیتال',
                'is_public' => true,
            ],
            [
                'group' => 'seo',
                'key' => 'seo.organization.schema',
                'value' => [
                    '@type' => 'Organization',
                    'name' => 'برتر دیجیتال',
                    'url' => 'https://bartardigital.com',
                ],
                'is_public' => true,
            ],
            [
                'group' => 'seo',
                'key' => 'seo.social_profiles',
                'value' => [],
                'is_public' => true,
            ],
            [
                'group' => 'seo',
                'key' => 'seo.webmaster_verification',
                'value' => [],
                'is_public' => false,
            ],
            [
                'group' => 'cms',
                'key' => 'cms.posts_per_page',
                'value' => 12,
                'is_public' => true,
            ],
            [
                'group' => 'cms',
                'key' => 'cms.comments_require_approval',
                'value' => true,
                'is_public' => false,
            ],
            [
                'group' => 'cms',
                'key' => 'cms.revisions_limit',
                'value' => 50,
                'is_public' => false,
            ],
            [
                'group' => 'theme',
                'key' => 'theme.colors.primary',
                'value' => '#4377bf',
                'is_public' => true,
            ],
            [
                'group' => 'theme',
                'key' => 'theme.colors.primary_hover',
                'value' => '#2867ad',
                'is_public' => true,
            ],
            [
                'group' => 'theme',
                'key' => 'theme.colors.accent',
                'value' => '#fb8333',
                'is_public' => true,
            ],
            [
                'group' => 'theme',
                'key' => 'theme.colors.charcoal',
                'value' => '#292929',
                'is_public' => true,
            ],
            [
                'group' => 'theme',
                'key' => 'theme.colors.surface',
                'value' => '#ffffff',
                'is_public' => true,
            ],
            [
                'group' => 'theme',
                'key' => 'theme.colors.background',
                'value' => '#f7f8fa',
                'is_public' => true,
            ],
            [
                'group' => 'theme',
                'key' => 'theme.colors.secondary',
                'value' => '#fb8333',
                'is_public' => true,
            ],
            ['group' => 'theme', 'key' => 'theme.colors.success', 'value' => '#28a745', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.danger', 'value' => '#ed1c24', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.warning', 'value' => '#fb8333', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.info', 'value' => '#00aae7', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.text', 'value' => '#4b4b4b', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.muted', 'value' => '#6c757d', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.border', 'value' => '#e5e5e5', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.header', 'value' => '#ffffff', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.footer', 'value' => '#363a3c', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.colors.special_sale', 'value' => '#ed1c24', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.radius.card', 'value' => 20, 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.radius.button', 'value' => 10, 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.radius.input', 'value' => 10, 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.layout.container', 'value' => 1500, 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.layout.sidebar', 'value' => 286, 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.shadow.card', 'value' => '0 0 10px rgba(0,0,0,.10)', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.typography.font_family', 'value' => 'Tahoma, Segoe UI, Arial, sans-serif', 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.typography.base_size', 'value' => 14, 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.loading.skeleton', 'value' => true, 'is_public' => true],
            ['group' => 'theme', 'key' => 'theme.loading.route_bar', 'value' => true, 'is_public' => true],
            [
                'group' => 'theme',
                'key' => 'theme.radius',
                'value' => '20px',
                'is_public' => true,
            ],
            [
                'group' => 'theme',
                'key' => 'theme.effects',
                'value' => [
                    'hover_lift' => true,
                    'glass_header' => true,
                    'reveal_sections' => true,
                ],
                'is_public' => true,
            ],
        ];
    }
}
