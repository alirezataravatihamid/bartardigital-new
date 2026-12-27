import Link from "next/link";
import { Icon } from "./Icon";
import { SmartImage } from "./SmartImage";

const groups = [
  ["برتر دیجیتال", [["آشنایی مختصر با برتر دیجیتال","/about-us"],["پاسخ به سوالات متداول","/faq"],["آدرس و اطلاعات تماس","/contact"],["بلاگ برتر دیجیتال","/blog"],["فرصت‌های شغلی","/jobs"]]],
  ["قبل از خرید", [["روش‌های خرید از برتر دیجیتال","/shopping-guide"],["شرایط فروش اقساطی گوشی در تبریز","/installment-mobile-tabriz"],["شرایط ضمانت تعویض ۷ روزه","/seven-day-return"],["شرایط گارانتی خدمات تکمیلی","/warranty"],["قوانین و مقررات","/terms-and-conditions"]]],
  ["بعد از خرید", [["تضمین رجیستری","/registry-guarantee"],["شرایط و رویه‌های بازگرداندن کالا","/returns"],["پیگیری مرسوله","/account/orders"],["پیگیری سفارشات","/account/orders"],["صدای مشتریان برتر دیجیتال","/contact"],["سیستم وفاداری مشتریان","/account"]]],
  ["محصولات", [["خرید گوشی سامسونگ","/brand/samsung"],["خرید گوشی شیائومی","/brand/xiaomi"],["خرید آیفون","/brand/apple"],["خرید گوشی موتورولا","/brand/motorola"],["خرید پاوربانک","/search/پاوربانک"],["خرید کنسول پلی استیشن","/search/پلی استیشن"],["خرید لوازم گیمینگ","/search/گیمینگ"],["خرید هدست و هندزفری","/search/هندزفری"],["خرید انواع کابل","/search/کابل"],["خرید انواع شارژر","/search/شارژر"],["خرید انواع کاور و کیف","/search/کاور"],["خرید انواع محافظ صفحه نمایش","/search/گلس"]]],
] as const;

const socials = [
  ["linkedin.jpg", "لینکدین", "https://www.linkedin.com/company/bartardigital"],
  ["aparat.jpg", "آپارات", "https://www.aparat.com/bartardigital"],
  ["bale.jpg", "بله", "https://ble.ir/bartardigital"],
  ["telegram.jpg", "تلگرام", "https://t.me/bartardigital"],
  ["instagram.jpg", "اینستاگرام", "https://instagram.com/bartardigital"],
] as const;

const namads = [
  ["/theme/img/enamad5.webp", "نماد اعتماد الکترونیکی"],
  ["/theme/img/samandehi2.webp", "ساماندهی"],
  ["/theme/img/khalagh2.webp", "شرکت خلاق"],
  ["/theme/img/nezam-senfi3.webp", "نظام صنفی رایانه‌ای"],
  ["/theme/img/fata.webp", "پلیس فتا"],
] as const;

export async function Footer() {
  return <footer className="btFooter originalBartarFooter">
    <section className="bartarContactStrip">
      <div className="container">
        <strong>اگر سوالی دارید با ما تماس بگیرید!</strong>
        <div className="bartarPhones">
          <span>شعبه ستاره باران: <a href="tel:+984133142931"><Icon name="phone"/> ۳۱ ۲۹ ۱۴ ۳۳ - ۰۴۱</a></span>
          <span>شعبه مهستان: <a href="tel:+984135541997"><Icon name="phone"/> ۹۷ ۱۹ ۵۴ ۳۵ - ۰۴۱</a></span>
        </div>
        <Link href="/faq"><Icon name="check"/> سوالات متداول</Link>
      </div>
    </section>

    <section className="bartarFooterTrust container">
      <div className="bartarFooterStory">
        <h3>برتر دیجیتال، رضایت پس از خرید</h3>
        <p>هدف ما در برتر دیجیتال، چشاندن طعم خریدی مطمئن و در عین حال راحت به مشتریانمان است. از ابتدای تاسیس، ماموریت ما حل مشکل سردرگمی و لزوم صرف زمان و هزینه برای اطمینان از اصالت، کیفیت و قیمت مناسب کالا در روش خرید سنتی می‌باشد. کلیه اجناس ارائه شده در این فروشگاه، کالای اصل بوده و به همراه تضمین اصالت کالا و ۷ روز مهلت تست و تعویض کالا در صورت وجود هر گونه ایراد فنی، عرضه می‌شود. قیمت‌های رقابتی این فروشگاه، به دلیل عرضه مستقیم محصول از وارد کنندگان رسمی به مشتریان گرامی و کاهش هزینه‌های واسطه‌گری، امکان پذیر شده است. هم اکنون وقت آن رسیده که زمان و انرژی ارزشمند خود را به جای صرف کردن در خیابانها و فروشگاههای مختلف، برای خانواده و کارهای شخصی خود اختصاص داده و اطمینان از خرید خود را به ما بسپارید.</p>
        <h4>ما را در شبکه‌های اجتماعی دنبال نمایید:</h4>
        <div className="bartarFooterSocials">{socials.map(([file,label,url]) => <a key={file} href={url} target="_blank" rel="noreferrer" aria-label={label} title={label}><SmartImage src={`/theme/img/socials/${file}`} alt={label}/></a>)}</div>
      </div>
      <aside className="bartarFooterNamads"><h3>نمادهای اعتماد</h3><div>{namads.map(([src,alt]) => <span key={src}><SmartImage src={src} alt={alt}/></span>)}</div></aside>
    </section>

    <section className="bartarFooterLinks"><div className="container">{groups.map(([title,links]) => <section key={title}><h4>{title}</h4><ul>{links.map(([label,url]) => <li key={`${title}-${label}`}><Link href={url}>{label}</Link></li>)}</ul></section>)}</div></section>

    <section className="bartarFooterBottom"><div className="container"><SmartImage src="/legacy/img/bartar-logo-black-white.png" alt="برتر دیجیتال"/><p>استفاده از مطالب با ذکر منبع بلامانع است. کلیه حقوق این سایت برای شرکت برتر دیجیتال تکین تجارت (سهامی خاص) محفوظ است.</p><a href="#top" aria-label="بازگشت به بالا"><Icon name="arrowUp"/></a></div></section>
  </footer>;
}
