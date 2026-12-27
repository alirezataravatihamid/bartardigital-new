import type { PanelIconName } from "@/components/Icon";

export type Item = [label: string, url: string, icon: PanelIconName];
export type Group = {
  key: string;
  label: string;
  icon: PanelIconName;
  items: Item[];
};

export const adminGroups: Group[] = [
  {
    key: "overview",
    label: "نمای کلی و گزارش‌ها",
    icon: "home",
    items: [
      ["داشبورد", "/", "home"],
      ["گزارش‌های پیشرفته", "/reports", "reports"],
      ["مرکز حسابداری", "/accounting", "accounting"],
      ["اعلان‌ها", "/notifications", "bell"],
    ],
  },
  {
    key: "catalog",
    label: "کالا و کاتالوگ",
    icon: "products",
    items: [
      ["محصولات", "/products", "products"],
      ["افزودن محصول", "/products/new", "plus"],
      ["ویرایش گروهی", "/products/bulk-editor", "bulk"],
      ["انبار و موجودی", "/operations/warehouses", "warehouse"],
      ["دسته و برند", "/catalog", "catalog"],
      ["دیدگاه محصولات", "/products/reviews", "star"],
      ["پرسش‌های کالا", "/products/questions", "question"],
    ],
  },
  {
    key: "commerce",
    label: "فروش و مشتری",
    icon: "orders",
    items: [
      ["سفارش‌ها", "/orders", "orders"],
      ["مشتریان", "/customers", "customers"],
      ["فروشندگان", "/sellers", "sellers"],
      ["درخواست کالای فروشندگان", "/sellers/requests", "request"],
      ["تسویه فروشندگان", "/sellers/settlements", "settlement"],
      ["حمل‌ونقل و تحویل", "/settings/shipping", "shipping"],
      ["گارانتی‌ها", "/settings/warranties", "warranty"],
    ],
  },
  {
    key: "marketing",
    label: "بازاریابی و قیمت",
    icon: "flash",
    items: [
      ["کدهای تخفیف", "/marketing/coupons", "coupon"],
      ["بازاریابی ایمیلی", "/marketing/email", "mail"],
      ["فروش شگفت‌انگیز", "/marketing/flash-sale", "flash"],
      ["قیمت‌گذاری خودکار", "/settings/auto-pricing", "pricing"],
    ],
  },
  {
    key: "content",
    label: "محتوا و سئو",
    icon: "posts",
    items: [
      ["نوشته‌های بلاگ", "/content/posts", "posts"],
      ["پروفایل نویسندگان", "/content/authors", "customers"],
      ["برگه‌ها", "/content/pages", "pages"],
      ["دسته و برچسب محتوا", "/content/taxonomies", "taxonomy"],
      ["دیدگاه‌های بلاگ", "/content/comments", "comments"],
      ["رسانه", "/content/media", "media"],
      ["منوها", "/content/menus", "menu"],
      ["خبرنامه", "/content/newsletter", "mail"],
      ["سئو و ریدایرکت", "/seo", "seo"],
    ],
  },
  {
    key: "system",
    label: "سیستم و دسترسی",
    icon: "theme",
    items: [
      ["فیلدهای سفارشی", "/content/custom-fields", "fields"],
      ["قالب‌های محتوا", "/content/templates", "template"],
      ["گردش‌کار محتوا", "/content/workflows", "workflow"],
      ["نقش‌ها و دسترسی", "/security/roles", "roles"],
      ["تنظیمات ظاهر", "/settings/theme", "theme"],
      ["هوش مصنوعی محتوا", "/settings/ai", "ai"],
      ["نسخه برنامه‌ها", "/settings/versions", "versions"],
      ["بکاپ دیتابیس", "/settings/backups", "backup"],
      ["سلامت سیستم", "/settings/system-health", "health"],
    ],
  },
];

export const sellerItems: Item[] = [
  ["داشبورد فروشنده", "/", "home"],
  ["کالاهای من", "/seller/products", "products"],
  ["پیشنهادهای فروش", "/seller/offers", "catalog"],
  ["قیمت‌گذاری", "/seller/pricing", "pricing"],
  ["موجودی و انبار", "/seller/inventory", "warehouse"],
  ["سفارش‌ها", "/seller/orders", "orders"],
  ["ارسال‌ها", "/seller/shipments", "shipping"],
  ["مرجوعی‌ها", "/seller/returns", "refresh"],
  ["گزارش مالی", "/seller/finance", "accounting"],
  ["اعلان‌ها", "/notifications", "bell"],
];
