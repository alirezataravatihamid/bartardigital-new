<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Coupon;
use App\Models\DeliverySlot;
use App\Models\Product;
use App\Models\Role;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\User;
use App\Models\WalletAccount;
use App\Models\WalletTransaction;
use App\Models\Warranty;
use Illuminate\Database\Seeder;

final class EnterpriseMarketplaceSeeder extends Seeder
{
    public function run(): void
    {
        $warranties = [
            Warranty::query()->updateOrCreate(['code' => 'company-18'], ['name' => 'گارانتی ۱۸ ماهه شرکتی', 'provider_name' => 'برتر سرویس', 'duration_months' => 18, 'pricing_type' => 'fixed', 'amount' => 1250000, 'is_active' => true, 'position' => 1]),
            Warranty::query()->updateOrCreate(['code' => 'vip-24'], ['name' => 'گارانتی VIP بیست‌وچهار ماهه', 'provider_name' => 'برتر سرویس VIP', 'duration_months' => 24, 'pricing_type' => 'percent', 'amount' => 4, 'max_amount' => 6500000, 'is_active' => true, 'position' => 2]),
            Warranty::query()->updateOrCreate(['code' => 'basic-12'], ['name' => 'گارانتی ۱۲ ماهه اقتصادی', 'provider_name' => 'دیجیتال سرویس', 'duration_months' => 12, 'pricing_type' => 'fixed', 'amount' => 650000, 'is_active' => true, 'position' => 3]),
        ];
        Product::query()->get()->each(function (Product $product) use ($warranties): void {
            $product->warranties()->sync([
                $warranties[0]->id => ['is_default' => true, 'position' => 1],
                $warranties[1]->id => ['is_default' => false, 'position' => 2],
                $warranties[2]->id => ['is_default' => false, 'position' => 3],
            ]);
        });

        $tehran = ShippingZone::query()->updateOrCreate(['name' => 'تهران و شهرهای فوری'], ['provinces' => ['تهران'], 'cities' => ['تهران', 'ری', 'شمیرانات'], 'is_active' => true, 'position' => 1]);
        $nationwide = ShippingZone::query()->updateOrCreate(['name' => 'سراسر کشور'], ['provinces' => [], 'cities' => [], 'is_active' => true, 'position' => 20]);

        $express = ShippingMethod::query()->updateOrCreate(['code' => 'instant-tehran'], ['name' => 'ارسال فوری برتر', 'description' => 'تحویل همان‌روز در مناطق پشتیبانی‌شده تهران', 'cost' => 165000, 'estimated_days_min' => 0, 'estimated_days_max' => 0, 'is_active' => true, 'position' => 1]);
        $courier = ShippingMethod::query()->updateOrCreate(['code' => 'courier'], ['name' => 'پیک و تیپاکس', 'description' => 'ارسال سریع شهری و بین‌شهری', 'cost' => 95000, 'free_above' => 120000000, 'estimated_days_min' => 1, 'estimated_days_max' => 2, 'is_active' => true, 'position' => 2]);
        $post = ShippingMethod::query()->updateOrCreate(['code' => 'post'], ['name' => 'پست پیشتاز', 'description' => 'ارسال استاندارد به سراسر کشور', 'cost' => 65000, 'free_above' => 180000000, 'estimated_days_min' => 2, 'estimated_days_max' => 5, 'is_active' => true, 'position' => 3]);

        $express->shippingZones()->sync([$tehran->id => ['cost' => 165000, 'estimated_days_min' => 0, 'estimated_days_max' => 0, 'same_day' => true, 'cutoff_time' => '16:00:00', 'is_active' => true]]);
        $courier->shippingZones()->sync([$tehran->id => ['cost' => 85000, 'free_above' => 120000000, 'estimated_days_min' => 1, 'estimated_days_max' => 1, 'same_day' => false, 'is_active' => true], $nationwide->id => ['cost' => 110000, 'free_above' => 150000000, 'estimated_days_min' => 1, 'estimated_days_max' => 3, 'same_day' => false, 'is_active' => true]]);
        $post->shippingZones()->sync([$nationwide->id => ['cost' => 65000, 'free_above' => 180000000, 'estimated_days_min' => 2, 'estimated_days_max' => 5, 'same_day' => false, 'is_active' => true]]);

        foreach ([
            [$express, $tehran, '۱۰ تا ۱۳', '10:00:00', '13:00:00', 25, 0],
            [$express, $tehran, '۱۴ تا ۱۷', '14:00:00', '17:00:00', 25, 0],
            [$express, $tehran, '۱۸ تا ۲۱', '18:00:00', '21:00:00', 18, 45000],
            [$courier, $tehran, '۹ تا ۱۵', '09:00:00', '15:00:00', 50, 0],
            [$post, $nationwide, 'بازه اداری', '08:00:00', '18:00:00', null, 0],
        ] as [$method, $zone, $label, $starts, $ends, $capacity, $extra]) {
            DeliverySlot::query()->updateOrCreate(['shipping_method_id' => $method->id, 'shipping_zone_id' => $zone->id, 'label' => $label], ['weekdays' => [0,1,2,3,4,5,6], 'starts_at' => $starts, 'ends_at' => $ends, 'capacity' => $capacity, 'extra_cost' => $extra, 'lead_time_minutes' => $method->id === $express->id ? 90 : 720, 'is_active' => true, 'position' => 1]);
        }

        $customer = User::query()->updateOrCreate(['email' => 'customer@bartardigital.test'], ['name' => 'مشتری آزمایشی', 'mobile' => '09121111111', 'password' => 'ChangeMe123!', 'email_verified_at' => now(), 'is_active' => true]);
        $customerRole = Role::query()->where('slug', 'customer')->first();
        if ($customerRole) $customer->roles()->syncWithoutDetaching([$customerRole->id]);
        $wallet = WalletAccount::query()->firstOrCreate(['user_id' => $customer->id], ['balance' => 0, 'blocked_balance' => 0, 'status' => 'active']);
        if (! WalletTransaction::query()->where('user_id', $customer->id)->where('reference', 'DEMO-WALLET-INITIAL')->exists()) {
            $wallet->update(['balance' => 3500000]);
            WalletTransaction::query()->create(['wallet_account_id' => $wallet->id, 'user_id' => $customer->id, 'direction' => 'credit', 'type' => 'gift', 'amount' => 3500000, 'balance_after' => 3500000, 'reference' => 'DEMO-WALLET-INITIAL', 'description' => 'اعتبار آزمایشی برای تست کیف پول']);
        }

        Coupon::query()->updateOrCreate(['code' => 'WELCOME10'], ['name' => 'خوش‌آمدگویی ۱۰ درصدی', 'type' => 'percent', 'amount' => 10, 'minimum_amount' => 5000000, 'maximum_discount' => 2500000, 'usage_limit' => 500, 'usage_limit_per_user' => 1, 'is_active' => true, 'conditions' => ['first_order_only' => true]]);
        Coupon::query()->updateOrCreate(['code' => 'CUSTOMER500'], ['name' => 'تخفیف اختصاصی مشتری آزمایشی', 'type' => 'fixed', 'amount' => 500000, 'minimum_amount' => 3000000, 'usage_limit' => 10, 'usage_limit_per_user' => 2, 'is_active' => true, 'conditions' => ['user_ids' => [$customer->id]]]);

        Role::query()->where('slug', 'super-admin')->update(['color' => '#e65100']);
        Role::query()->where('slug', 'customer')->update(['color' => '#1f7a5a']);
        Role::query()->where('slug', 'seller-owner')->update(['color' => '#4377bf']);
    }
}
