# راه‌اندازی Push Notification برتر دیجیتال

مرکز اعلان داخل سایت بدون Firebase هم کار می‌کند و همه اعلان‌ها در دیتابیس ثبت می‌شوند. برای نمایش Push واقعی در مرورگر و دستگاه کاربر/مدیر، Firebase را یک‌بار تنظیم کنید.

## 1) ساخت پروژه و Web App

در Firebase Console یک Project بسازید، سپس از Project settings یک Web App ایجاد کنید. مقادیر Web App را در هر دو فایل زیر قرار دهید:

- `bartardigital-storefront/.env.local`
- `bartardigital-panel/.env.local`

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_VAPID_KEY=
```

مقادیر `NEXT_PUBLIC_*` تنظیمات عمومی Web App هستند و secret محسوب نمی‌شوند.

## 2) ساخت VAPID Key

در Firebase Console به Cloud Messaging بروید و در بخش Web Push certificates یک Key Pair بسازید. Public key را در `NEXT_PUBLIC_FIREBASE_VAPID_KEY` قرار دهید.

## 3) ساخت Service Account برای Backend

در Project settings > Service accounts یک Private Key JSON بسازید. فایل JSON را فقط روی سرور نگه دارید؛ آن را داخل Git، ZIP عمومی یا فضای وب قرار ندهید.

برای Laragon پیشنهاد:

```text
C:\laragon\www\bartardigital\bartardigital-api\storage\app\firebase-service-account.json
```

در `bartardigital-api/.env`:

```env
FIREBASE_ENABLED=true
FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
FIREBASE_CREDENTIALS_PATH=C:\laragon\www\bartardigital\bartardigital-api\storage\app\firebase-service-account.json
```

سپس:

```bat
cd C:\laragon\www\bartardigital\bartardigital-api
php artisan optimize:clear
```

## 4) Queue باید روشن باشد

Push از Queue با نام `notifications` ارسال می‌شود. `RUN-ALL-WINDOWS.bat` worker پروژه را با Queueهای لازم اجرا می‌کند. در اجرای دستی:

```bat
php artisan queue:work redis --queue=critical,notifications,default,exports --tries=3
```

## 5) فعال‌سازی روی دستگاه

- مشتری: وارد `/account/notifications` شود و «فعال‌سازی Push» را بزند.
- مدیر: از زنگ اعلان بالای پنل یا `/notifications` گزینه «فعال‌سازی Push» را بزند.
- فروشنده: همین قابلیت در Panel فروشنده با app name مجزا ثبت می‌شود.

هر دستگاه FCM token مستقل دارد و قابل revoke شدن است.

## 6) HTTPS

Web Push در محیط Production به HTTPS نیاز دارد. `localhost`/`127.0.0.1` برای توسعه مرورگر استثنا هستند. روی دامنه واقعی SSL معتبر داشته باشید.

## رفتار سیستم

- اعلان داخل سایت همیشه در Database Notification ذخیره می‌شود.
- رویدادهای مهم مثل سفارش، پرداخت، مرجوعی، دیدگاه/پرسش، فروشنده و هشدار موجودی می‌توانند Push هم ارسال کنند.
- رویدادهای کم‌اهمیت مثل بعضی ویرایش‌های محتوا/محصول فقط در Inbox مدیر ثبت می‌شوند تا Push بی‌رویه تولید نشود.
- وقتی پنل باز است، Foreground message همان لحظه لیست اعلان و badge را refresh می‌کند.
- وقتی سایت بسته/پس‌زمینه است، Service Worker اعلان سیستم را نمایش می‌دهد و کلیک روی آن به `action_url` مربوط هدایت می‌شود.

## تست سریع

بعد از تنظیم Firebase، پروژه را restart کنید، وارد حساب شوید و Push را فعال کنید. سپس یک سفارش/دیدگاه/پرسش کنترلی ثبت کنید. مدیر باید آن رویداد را در `/notifications` ببیند؛ برای رویدادهای Push-enabled اعلان مرورگر نیز باید نمایش داده شود.
