<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;

final class AccessControlSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = $this->seedPermissions();

        $this->syncRole(
            slug: 'super-admin',
            name: 'مدیر کل',
            description: 'دسترسی کامل به تمام بخش‌های سامانه',
            permissionIds: $permissions->pluck('id')->all(),
        );

        $this->syncRole(
            slug: 'editor',
            name: 'سردبیر',
            description: 'مدیریت تحریریه، انتشار محتوا و سئو',
            permissionIds: $permissions->only([
                'cms.content.view',
                'cms.content.manage',
                'cms.content.publish',
                'cms.content.view_revisions',
                'cms.content.restore_revision',
                'cms.comments.moderate',
                'cms.media.manage',
                'cms.taxonomy.manage',
                'cms.workflows.manage',
                'cms.custom_fields.manage',
                'cms.menus.manage',
                'cms.templates.manage',
                'cms.newsletter.manage',
                'seo.analyze',
                'seo.manage',
                'seo.redirects.manage',
                'seo.sitemap.manage',
            ])->pluck('id')->all(),
        );

        $this->syncRole(
            slug: 'author',
            name: 'نویسنده',
            description: 'ایجاد و ویرایش محتوای تحریریه',
            permissionIds: $permissions->only([
                'cms.content.view',
                'cms.content.manage',
                'cms.content.view_revisions',
                'cms.media.manage',
                'seo.analyze',
            ])->pluck('id')->all(),
        );

        $this->syncRole(
            slug: 'seller-owner',
            name: 'مالک فروشگاه',
            description: 'مدیریت فروشگاه، قیمت، موجودی و سفارش‌های فروشنده',
            permissionIds: $permissions->only([
                'seller.panel.access',
                'seller.offers.manage',
                'inventory.manage',
                'orders.seller.manage',
            ])->pluck('id')->all(),
        );

        $this->syncRole(
            slug: 'customer',
            name: 'مشتری',
            description: 'کاربر مشتری فروشگاه',
            permissionIds: [],
        );
    }

    /**
     * @return Collection<string, Permission>
     */
    private function seedPermissions(): Collection
    {
        return collect($this->permissionDefinitions())
            ->mapWithKeys(function (array $definition): array {
                [$slug, $name, $group, $description] = $definition;

                $permission = Permission::query()->updateOrCreate(
                    ['slug' => $slug],
                    [
                        'name' => $name,
                        'group' => $group,
                        'description' => $description,
                    ],
                );

                return [$slug => $permission];
            });
    }

    /**
     * @return list<array{string, string, string, string|null}>
     */
    private function permissionDefinitions(): array
    {
        return [
            ['cms.content.view', 'مشاهده محتوا', 'cms', null],
            ['cms.content.manage', 'ایجاد و ویرایش محتوا', 'cms', null],
            ['cms.content.publish', 'انتشار و زمان‌بندی محتوا', 'cms', null],
            ['cms.content.view_revisions', 'مشاهده بازبینی‌ها', 'cms', null],
            ['cms.content.restore_revision', 'بازیابی بازبینی', 'cms', null],
            ['cms.comments.moderate', 'مدیریت دیدگاه‌ها', 'cms', null],
            ['cms.media.manage', 'مدیریت کتابخانه رسانه', 'cms', null],
            ['cms.taxonomy.manage', 'مدیریت دسته، برچسب و Taxonomy', 'cms', null],
            ['cms.types.manage', 'مدیریت انواع محتوا', 'cms', null],
            ['cms.workflows.manage', 'مدیریت گردش‌کار تحریریه', 'cms', null],
            ['cms.custom_fields.manage', 'مدیریت فیلدهای سفارشی', 'cms', null],
            ['cms.menus.manage', 'مدیریت منوها', 'cms', null],
            ['cms.templates.manage', 'مدیریت قالب‌های محتوا', 'cms', null],
            ['cms.newsletter.manage', 'مدیریت خبرنامه', 'cms', null],
            ['seo.analyze', 'تحلیل سئو و خوانایی', 'seo', null],
            ['seo.manage', 'مدیریت تنظیمات سئو', 'seo', null],
            ['seo.redirects.manage', 'مدیریت ریدایرکت‌ها', 'seo', null],
            ['seo.sitemap.manage', 'مدیریت نقشه سایت', 'seo', null],
            ['settings.manage', 'مدیریت تنظیمات سامانه و ظاهر', 'settings', null],
            ['catalog.view', 'مشاهده کاتالوگ', 'catalog', null],
            ['catalog.manage', 'مدیریت کاتالوگ', 'catalog', null],
            ['catalog.reviews.manage', 'مدیریت دیدگاه‌های محصول', 'catalog', null],
            ['marketing.manage', 'مدیریت کدهای تخفیف و کمپین‌ها', 'marketing', null],
            ['shipping.manage', 'مدیریت روش‌های ارسال', 'shipping', null],
            ['customers.manage', 'مدیریت مشتریان', 'customers', null],
            ['seller.manage', 'مدیریت فروشندگان', 'marketplace', null],
            ['seller.panel.access', 'دسترسی به پنل فروشنده', 'marketplace', null],
            ['seller.offers.manage', 'مدیریت پیشنهادهای فروش', 'marketplace', null],
            ['inventory.manage', 'مدیریت موجودی', 'inventory', null],
            ['orders.manage', 'مدیریت همه سفارش‌ها', 'orders', null],
            ['orders.seller.manage', 'مدیریت سفارش‌های فروشنده', 'orders', null],
            ['roles.manage', 'مدیریت نقش و دسترسی', 'security', null],
            ['notifications.manage', 'مدیریت اعلان‌ها', 'notification', null],
            ['app_versions.manage', 'مدیریت نسخه برنامه', 'platform', null],
        ];
    }

    /**
     * @param list<string> $permissionIds
     */
    private function syncRole(
        string $slug,
        string $name,
        string $description,
        array $permissionIds,
    ): void {
        $role = Role::query()->updateOrCreate(
            ['slug' => $slug],
            [
                'name' => $name,
                'description' => $description,
                'is_system' => true,
            ],
        );

        $role->permissions()->sync($permissionIds);
    }
}
