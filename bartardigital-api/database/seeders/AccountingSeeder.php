<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\AccountingAccount;
use Illuminate\Database\Seeder;

final class AccountingSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            ['code' => '1100', 'name' => 'بانک و درگاه‌های پرداخت', 'type' => 'asset', 'normal_balance' => 'debit', 'system_key' => 'cash'],
            ['code' => '1110', 'name' => 'تسویه داخلی کیف پول', 'type' => 'asset', 'normal_balance' => 'debit', 'system_key' => 'wallet_clearing'],
            ['code' => '1200', 'name' => 'موجودی کالا', 'type' => 'asset', 'normal_balance' => 'debit', 'system_key' => 'inventory'],
            ['code' => '2100', 'name' => 'حساب‌های پرداختنی فروشندگان', 'type' => 'liability', 'normal_balance' => 'credit', 'system_key' => 'seller_payable'],
            ['code' => '3100', 'name' => 'حقوق مالکانه و مانده سنواتی', 'type' => 'equity', 'normal_balance' => 'credit', 'system_key' => 'equity'],
            ['code' => '4100', 'name' => 'فروش کالا و خدمات', 'type' => 'revenue', 'normal_balance' => 'credit', 'system_key' => 'product_sales'],
            ['code' => '4110', 'name' => 'درآمد ارسال', 'type' => 'revenue', 'normal_balance' => 'credit', 'system_key' => 'shipping_revenue'],
            ['code' => '4120', 'name' => 'درآمد کمیسیون بازارگاه', 'type' => 'revenue', 'normal_balance' => 'credit', 'system_key' => 'marketplace_commission'],
            ['code' => '5100', 'name' => 'بهای تمام‌شده کالای فروش‌رفته', 'type' => 'expense', 'normal_balance' => 'debit', 'system_key' => 'cogs'],
            ['code' => '5200', 'name' => 'تخفیفات و پروموشن فروش', 'type' => 'expense', 'normal_balance' => 'debit', 'system_key' => 'discount_expense'],
            ['code' => '5300', 'name' => 'هزینه‌ها و تعدیلات عملیاتی', 'type' => 'expense', 'normal_balance' => 'debit', 'system_key' => 'operating_expense'],
        ];

        foreach ($rows as $row) {
            AccountingAccount::query()->firstOrCreate(['system_key' => $row['system_key']], $row + ['is_active' => true]);
        }
    }
}
