# گزارش اعتبارسنجی BartarDigital V14

## کنترل های انجام شده روی سورس تحویلی

- UI Quality Gate V14: پاس
- importهای محلی Storefront: 251 مورد، بدون مسیر گمشده
- importهای محلی Panel: 155 مورد، بدون مسیر گمشده
- کلاس های Laravel: 282 مورد، بدون import گمشده در کنترل integrity
- Route Actionهای Laravel: 195 مورد، بدون ایراد ساختاری
- جدول های Migration: 102 مورد، بدون create تکراری
- PHP Syntax: 420 فایل، بدون خطای syntax
- TypeScript/TSX Syntax: 195 فایل، بدون parse error
- حداقل فونت صریح در CSSهای V14: 12.5px
- V13 از layout و پوشه styleهای فعال حذف شده است
- فایل `.env` واقعی داخل بسته نیست
- فایل فونت باینری یا آرشیو فونت داخل بسته نیست
- backup دیتابیس و فایل log داخل بسته Production قرار نمی گیرد
- اعراب عربی در فایل های UI پیدا نشد

## تست Runtime

سورس اولیه بدون `node_modules` و بدون `vendor` تحویل شده بود و محیط ساخت فعلی دسترسی قابل اتکا به registry خارجی برای نصب dependencyها نداشت. به همین دلیل Build کامل Next.js، ESLint dependency-aware و Laravel runtime test suite در این محیط اجرا نشد.

برای همین `VERIFY-V14-WINDOWS.bat` داخل بسته قرار دارد. بعد از `INSTALL-FIRST-TIME-WINDOWS.bat` این فایل TypeScript، ESLint، Build فروشگاه، Build پنل مدیر، Build پنل فروشنده و تست Laravel را روی dependencyهای نصب شده اجرا می کند.

## Performance

V14 موانع اصلی سمت UI مانند فونت خارجی در مسیر بحرانی، لودر تمام صفحه، polling اضافه، اندازه های ریز UI و CSSهای نسخه ای روی هم را کاهش داده است. عدد نهایی Lighthouse به سرور، TTFB، دیتای واقعی، تصاویر واقعی، CDN و سرویس های ثالث نیز وابسته است و باید روی دامنه Production اندازه گیری شود.
