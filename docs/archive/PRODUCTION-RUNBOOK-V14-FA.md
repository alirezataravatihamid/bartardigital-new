# راه‌اندازی Production — BartarDigital V14

## 1) پیش‌نیازها

- PHP 8.2+ با `pdo_mysql`, `curl`, `intl`, `mbstring`, `redis`
- MySQL/MariaDB
- Redis
- Composer 2
- Node.js 22+
- pnpm 10.15+
- `mysqldump` برای بکاپ داخل پنل
- Nginx + PHP-FPM + Supervisor و PM2 در Linux production

اسکریپت `bartardigital-infrastructure/scripts/setup-ubuntu.sh` Redis و `php8.2-redis` را هم نصب می‌کند.

## 2) تنظیم Backend

فایل `.env` را از `.env.production.example` بسازید و DB/MAIL/domainها را وارد کنید. تنظیمات اصلی Performance:

```env
SESSION_DRIVER=redis
CACHE_STORE=redis
QUEUE_CONNECTION=redis
REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_DB=0
REDIS_CACHE_DB=1
MYSQLDUMP_PATH=mysqldump
```

سپس:

```bash
composer install --no-dev --prefer-dist --optimize-autoloader
php artisan migrate --force
php artisan storage:link
php artisan optimize
```

Migrationها افزایشی هستند و قبل از Deploy باید از دیتابیس و storage نسخه پشتیبان تهیه شود.

## 3) Queue و Scheduler

حداقل یک worker و scheduler باید همیشه فعال باشند:

```bash
php artisan queue:work redis --queue=critical,notifications,default,exports --sleep=1 --tries=3 --timeout=120
php artisan schedule:work
```

در Ubuntu فایل Supervisor آماده در `bartardigital-infrastructure/supervisor/bartardigital-api.conf` قرار دارد.

Scheduler این کارها را انجام می‌دهد:

- Auto Pricing: هر 5 دقیقه بررسی ruleهای due
- Backup: هر 15 دقیقه بررسی موعد policy
- Brevo: هر 10 دقیقه sync pending contacts
- Scheduler heartbeat: هر دقیقه

## 4) Redis

Redis جایگزین MySQL برای سفارش/موجودی/مالی نشده است. MySQL منبع اصلی داده است؛ Redis برای Cache/Session/Queue و کاتالوگ پرترافیک استفاده می‌شود. بعد از deploy از صفحه **تنظیمات ← سلامت و Redis** صحت اتصال را بررسی کنید.

## 5) Auto Pricing

از **تنظیمات ← قیمت‌گذاری خودکار**:

- URL و Token سرویس Dalga را ثبت کنید.
- برای هر دسته rule جدا بسازید.
- buy/sell sources، competition percentage، profit ranges، stock و interval را تعیین کنید.
- روی محصول `pricing_reference` و `auto_pricing_enabled` را از Bulk Editor یا فرم محصول تنظیم کنید.

اجرای دستی CLI:

```bash
php artisan pricing:auto-run
```

## 6) Backup

`mysqldump` باید برای user سرویس PHP قابل اجرا باشد. از **تنظیمات ← بکاپ دیتابیس** interval، retention و Gzip را مشخص کنید.

اجرای دستی:

```bash
php artisan system:backup-database
```

فایل‌ها در `storage/app/private/backups` نگهداری می‌شوند و از URL عمومی مستقیم قابل دسترسی نیستند.

## 7) Brevo

از **بازاریابی ← بازاریابی ایمیلی** API key و List IDs را وارد و sync را فعال کنید. contactهای کاربران، سفارش‌ها، کامنت‌ها و newsletter به registry داخلی وارد می‌شوند و worker زمان‌بندی‌شده آنها را sync می‌کند.

## 8) Build Web

Storefront:

```bash
cd bartardigital-storefront
pnpm install
pnpm typecheck
pnpm build
```

Admin/Seller:

```bash
cd bartardigital-panel
pnpm install
pnpm typecheck
pnpm build:production:all
```

## 9) Android با Capacitor

Storefront از مدل Hybrid استفاده می‌کند؛ قیمت، موجودی و صفحات داینامیک همیشه از HTTPS production بارگذاری می‌شوند:

```env
CAPACITOR_SERVER_URL=https://bartardigital.com
```

```bash
cd bartardigital-storefront
pnpm build:mobile
pnpm cap:android
```

برای Admin/Seller:

```env
CAPACITOR_MAIN_URL=https://admin.bartardigital.com
CAPACITOR_SELLER_URL=https://seller.bartardigital.com
```

```bash
cd bartardigital-panel
pnpm build:mobile:main
pnpm cap:android:main

pnpm build:mobile:seller
pnpm cap:android:seller
```

برای release APK/AAB، Android Studio را باز کرده و Signing Config واقعی production را تنظیم کنید. URLها باید HTTPS معتبر داشته باشند.

## 10) کنترل نهایی قبل از Go-live

ابتدا `VERIFY-V14-WINDOWS.bat` را در محیط ویندوز توسعه یا معادل دستورات آن را در CI اجرا کنید.

- `php artisan migrate:status`
- `php artisan route:list --path=api/v1`
- Storefront و Panel: `pnpm typecheck && pnpm build`
- Health panel: DB/Redis/Cache/Scheduler سبز
- یک backup دستی و دانلود آن
- یک rule Auto Pricing روی چند محصول محدود
- تست خرید واقعی تا ثبت Order Item و موجودی چندانباره
- تست پنل فروشنده با seller user جدا و کنترل عدم دسترسی به warehouse فروشنده دیگر
- تست `/special` و countdown روی mobile viewport
- تست مقاله: canonical/schema/TOC/share/lazyload
