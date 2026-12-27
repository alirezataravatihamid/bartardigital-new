# BartarDigital Unified Panel

یک کدبیس Next.js برای پنل مدیریت و فروشندگان است. با تغییر `NEXT_PUBLIC_PANEL_MODE` همین پروژه دو خروجی قابل انتشار می‌سازد؛ بک‌اند، قرارداد API و دیتابیس در هر دو حالت مشترک هستند.

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

Open http://localhost:3001. برای حالت مدیریت مقدار `NEXT_PUBLIC_PANEL_MODE=main` و برای حالت فروشنده مقدار `NEXT_PUBLIC_PANEL_MODE=seller` را در `.env.local` قرار دهید.

## Capacitor

بار اول پلتفرم‌های Native را اضافه کنید:

```bash
pnpm exec cap add android
# روی macOS برای iOS:
pnpm exec cap add ios
```

بعد از آن buildها را اجرا کنید:

```bash
pnpm build:mobile:main
pnpm cap:android:main

pnpm build:mobile:seller
pnpm cap:android:seller
```

برای iOS نیز دستورهای `cap:ios:main` و `cap:ios:seller` آماده هستند. این دو خروجی فقط app id، عنوان، منو و مجوزهای نقش را تغییر می‌دهند و به یک API Laravel مشترک متصل می‌شوند.
