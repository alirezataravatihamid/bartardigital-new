# نصب و ارتقای برتر دیجیتال نسخه ۱۶

## نصب تازه در Laragon

۱. ZIP را در پوشه‌ای تازه مانند `C:\laragon\www\bartardigital-v16` استخراج کنید.

۲. MySQL یا MariaDB را روشن کنید. PHP 8.2 یا جدیدتر، Composer 2 و Node.js 22 یا جدیدتر لازم‌اند. افزونه‌های PHP لازم در `bartardigital-api/composer.json` آمده‌اند و برای آزمون پیش‌فرض باید `pdo_sqlite` فعال باشد.

۳. در صورت نیاز، `bartardigital-api/.env.example` را پیش از نصب به `.env` کپی و مشخصات MySQL، `ADMIN_EMAIL`، `ADMIN_MOBILE` و `ADMIN_PASSWORD` را تنظیم کنید. `APP_KEY` تولیدشده را بعداً تغییر ندهید.

۴. از ترمینال Laragon و ریشه پروژه اجرا کنید:

```bat
INSTALL-FIRST-TIME-WINDOWS.bat
VERIFY-V16-WINDOWS.bat
RUN-PRODUCTION-WINDOWS.bat
```

نصب محلی با `SEED_DEMO_DATA=true`، محصولات، فروشندگان، پیشنهادها، دیدگاه‌ها و محتوای نمایشی را ایجاد می‌کند. این گزینه در فایل Production خاموش است. برای حالت توسعه از `RUN-V16-WINDOWS.bat` استفاده کنید.

## آدرس‌های محلی

| بخش | آدرس |
| --- | --- |
| فروشگاه | `http://localhost:3000` |
| ورود مدیر | `http://localhost:3001/login` |
| ورود فروشنده | `http://localhost:3002/login` |
| سلامت API | `http://127.0.0.1:8000/api/v1/health` |

برای ورود فروشنده، کاربر باید به فروشنده فعال متصل باشد. این اتصال از بخش فروشندگان مدیریت انجام می‌شود.

## افزودن محصولات تستی به نصب موجود

اگر پروژه قبلاً نصب شده و صفحه‌ها خالی هستند، در محیط محلی اجرا کنید:

```bat
LOAD-DEMO-PRODUCTS-WINDOWS.bat
```

این اسکریپت در `APP_ENV=production` متوقف می‌شود. برای حذف داده‌های یک دیتابیس واقعی از این بسته دستور خودکار ارائه نشده است تا اطلاعات اشتباهی پاک نشوند.

## ارتقای نصب قبلی

۱. از دیتابیس، فایل‌های `.env` و پوشه `bartardigital-api/storage/app` نسخه پشتیبان بگیرید.

۲. سورس را در پوشه تازه استخراج و `.env` بک‌اند و `.env.local` دو برنامه قبلی را منتقل کنید. `APP_KEY` را حفظ کنید.

۳. اجرا کنید:

```bat
UPDATE-PROJECT-WINDOWS.bat
RUN-PRODUCTION-WINDOWS.bat
```

به‌روزرسانی migrationهای لازم را اجرا می‌کند و داده موجود را با `migrate:fresh` یا `db:wipe` پاک نمی‌کند. برای اضافه‌کردن محتوای تستی، فقط در محیط محلی اسکریپت جداگانه بالا را اجرا کنید.

## اجرای محلی بدون Redis

برای نصب محلی می‌توانید این مقادیر را در `bartardigital-api/.env` قرار دهید و سپس `php artisan optimize:clear` اجرا کنید:

```dotenv
CACHE_STORE=file
SESSION_DRIVER=file
QUEUE_CONNECTION=database
```

## آزمون جداگانه MySQL

آزمون پیش‌فرض با SQLite اجرا می‌شود. برای MySQL یک دیتابیس خالی با نامی که به `_test` ختم می‌شود بسازید، `.env.testing.example` را به `.env.testing` کپی و اتصال را تنظیم کنید، سپس اجرا کنید:

```bat
VERIFY-V16-WINDOWS.bat mysql
```

محافظ آزمون استفاده از دیتابیس عادی یا `DB_URL` را رد می‌کند.

## اتصال سرویس‌ها

- دالگا: آدرس و توکن در تنظیمات قیمت‌گذاری مدیریت ثبت می‌شوند. دریافت قیمت ابتدا پیش‌نویس می‌سازد.
- پیامک و ایمیل: مقادیر فایل `.env` بک‌اند را با حساب واقعی تکمیل کنید.
- Push: راهنمای `FIREBASE-PUSH-SETUP-FA.md` را دنبال کنید و پردازش صف را فعال نگه دارید.
- فونت: تمام رابط از `/fonts/IRANYekanXVF.woff2` داخل پروژه استفاده می‌کند.

## استقرار Linux

از `.env.production.example` و تنظیمات `bartardigital-infrastructure` با دامنه، دیتابیس و کلیدهای واقعی استفاده کنید. فروشگاه و هر دو پنل به پردازش Node و API به PHP، MySQL و پردازش صف نیاز دارند. این پروژه خروجی HTML ساده برای آپلود روی هر هاست اشتراکی نیست. جزئیات آزمون‌ها در `VALIDATION-REPORT-V16-FA.md` آمده است.
