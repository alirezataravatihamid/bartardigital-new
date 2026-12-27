# تغییرات BartarDigital V14

V14 یک بازسازی UI Production است و هدف آن یکپارچه کردن تجربه فروشگاه و پنل بدون حذف قابلیت های تجاری موجود است.

## پنل مدیر و فروشنده

- Design Tokenهای واحد برای رنگ، فاصله، تایپوگرافی، border، radius و shadow
- بازطراحی Sidebar و Topbar با اندازه های ثابت و رفتار بهتر در موبایل
- حذف loader تمام صفحه از ناوبری عادی و نگه داشتن loading در بخش محتوای متغیر
- بازطراحی Login و حذف نمایش debug code
- ساخت و ویرایش محصول در صفحه کامل به جای modal
- Workbench محصول با ناحیه اصلی و ابزارهای مدیریت انتشار
- بهبود فرم ها، labelها، focus state، پیام خطا و empty state
- جدول های مدیریتی خواناتر و تبدیل مناسب به کارت در موبایل
- بهبود مدیریت تنوع محصول در موبایل
- حذف microcopy آزمایشی و placeholderهای نمونه
- افزایش حداقل اندازه متن UI و جلوگیری از badge/meta بسیار ریز

## Storefront

- هدر Mobile-First و هدر دسکتاپ مستقل
- منوی موبایل با بستن از بیرون، Escape و تغییر Route
- بازطراحی Home، ریل محصولات و کارت محصول
- بازطراحی Catalog، فیلتر، Sort و Pagination
- صفحه محصول سه ستونه در دسکتاپ: Gallery + اطلاعات + Buy Box
- Buy Box ثابت در دسکتاپ و Stack کامل در موبایل
- بهبود Cart، Checkout، Account، Search و Compare
- کنترل اندازه تصاویر برای کاهش Layout Shift
- Focus و Reduced Motion برای دسترس پذیری بهتر

## معماری CSS

Panel V14:

- `tokens.css`
- `shell.css`
- `foundation.css`
- `dashboard.css`
- `data.css`
- `product-editor.css`
- `seller.css`
- `auth.css`
- `accessibility.css`

Storefront V14:

- `tokens.css`
- `header.css`
- `home.css`
- `catalog.css`
- `product.css`
- `commerce.css`
- `footer-responsive.css`
- `mobile-menu.css`
- `product-responsive.css`
- `phone-density.css`
- `accessibility.css`

## Performance و امنیت

- حذف فایل فونت از بسته Production
- حذف `.env` واقعی و artifactهای Build از بسته
- کاهش pollingهای غیرضروری
- عدم نمایش OTP debug در UI
- Seed Production بدون رمز واقعی مدیر مجاز نیست
- Quality Gate اختصاصی UI و Source Integrity
