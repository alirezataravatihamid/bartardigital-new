const labels: Record<string, string> = {
  active: "فعال",
  inactive: "غیرفعال",
  out_of_stock: "ناموجود",
  published: "منتشرشده",
  draft: "پیش‌نویس",
  archived: "بایگانی",
  pending: "در انتظار",
  processing: "در حال پردازش",
  preparing: "آماده‌سازی",
  shipped: "ارسال‌شده",
  completed: "تکمیل‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  refunded: "بازپرداخت‌شده",
  paid: "پرداخت‌شده",
  unpaid: "پرداخت‌نشده",
  approved: "تأییدشده",
  rejected: "ردشده",
  requested: "درخواست جدید",
};
export const statusLabel = (status: string) => labels[status] ?? status;
export const statusTone = (status: string) =>
  ["active", "paid", "completed", "delivered", "published"].includes(status)
    ? "success"
    : ["pending", "processing", "preparing", "requested"].includes(status)
      ? "warning"
      : ["cancelled", "rejected", "refunded", "out_of_stock"].includes(status)
        ? "danger"
        : "";
export const money = (value: number) =>
  `${Number(value || 0).toLocaleString("fa-IR")} تومان`;
export const faDate = (value: string) =>
  new Date(value).toLocaleDateString("fa-IR", {
    month: "short",
    day: "numeric",
  });
