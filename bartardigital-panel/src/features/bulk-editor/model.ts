import type { BulkEditRow, ProductRow } from "@/lib/api";

export type FieldKind =
  | "text"
  | "number"
  | "boolean"
  | "category"
  | "brand"
  | "status"
  | "visibility"
  | "date"
  | "offer_status";
export interface Column {
  key: string;
  label: string;
  kind: FieldKind;
  group: "identity" | "pricing" | "inventory" | "publishing";
  offer?: boolean;
  nullable?: boolean;
}
export interface Target {
  offerId: string;
  warehouseId: string;
}
export interface Draft {
  row: ProductRow;
  changes: Record<string, unknown>;
  revision: string;
}
export type Drafts = Record<string, Draft>;
export type Offer = NonNullable<
  NonNullable<ProductRow["variants"]>[number]["offers"]
>[number];
export const columns: Column[] = [
  {
    key: "thumbnail_path",
    label: "مسیر تصویر اصلی",
    kind: "text",
    group: "identity",
    nullable: true,
  },
  {
    key: "short_description",
    label: "خلاصه محصول",
    kind: "text",
    group: "identity",
    nullable: true,
  },
  {
    key: "sku",
    label: "شناسه کالا",
    kind: "text",
    group: "identity",
    nullable: true,
  },
  {
    key: "category_id",
    label: "دسته‌بندی",
    kind: "category",
    group: "identity",
  },
  {
    key: "brand_id",
    label: "برند",
    kind: "brand",
    group: "identity",
    nullable: true,
  },
  {
    key: "price",
    label: "قیمت فروش",
    kind: "number",
    group: "pricing",
    offer: true,
  },
  {
    key: "compare_at_price",
    label: "قیمت قبل از تخفیف",
    kind: "number",
    group: "pricing",
    offer: true,
    nullable: true,
  },
  {
    key: "stock",
    label: "موجودی قابل فروش",
    kind: "number",
    group: "inventory",
    offer: true,
  },
  {
    key: "low_stock_threshold",
    label: "حد هشدار موجودی",
    kind: "number",
    group: "inventory",
    offer: true,
  },
  {
    key: "buy_price",
    label: "قیمت خرید",
    kind: "number",
    group: "pricing",
    nullable: true,
  },
  {
    key: "min_profit",
    label: "حداقل سود",
    kind: "number",
    group: "pricing",
    nullable: true,
  },
  {
    key: "pricing_reference",
    label: "شناسه دالگا",
    kind: "text",
    group: "pricing",
    nullable: true,
  },
  {
    key: "auto_pricing_enabled",
    label: "قیمت‌گذاری خودکار",
    kind: "boolean",
    group: "pricing",
  },
  { key: "status", label: "وضعیت انتشار", kind: "status", group: "publishing" },
  {
    key: "offer_status",
    label: "وضعیت فروش",
    kind: "offer_status",
    group: "inventory",
    offer: true,
  },
  {
    key: "is_featured",
    label: "محصول ویژه",
    kind: "boolean",
    group: "publishing",
  },
  {
    key: "catalog_visibility",
    label: "نمایش در کاتالوگ",
    kind: "visibility",
    group: "publishing",
  },
  {
    key: "badge_text",
    label: "برچسب محصول",
    kind: "text",
    group: "publishing",
    nullable: true,
  },
  {
    key: "catalog_order",
    label: "اولویت نمایش",
    kind: "number",
    group: "publishing",
  },
  {
    key: "sale_starts_at",
    label: "شروع تخفیف",
    kind: "date",
    group: "publishing",
    nullable: true,
  },
  {
    key: "sale_ends_at",
    label: "پایان تخفیف",
    kind: "date",
    group: "publishing",
    nullable: true,
  },
  {
    key: "sale_countdown_enabled",
    label: "شمارش معکوس",
    kind: "boolean",
    group: "publishing",
  },
  {
    key: "allow_reviews",
    label: "ثبت دیدگاه",
    kind: "boolean",
    group: "publishing",
  },
];
export const operationFields: Column[] = [
  { key: "name", label: "نام محصول", kind: "text", group: "identity" },
  ...columns,
];

export const defaultColumns = [
  "sku",
  "price",
  "compare_at_price",
  "stock",
  "buy_price",
  "pricing_reference",
  "auto_pricing_enabled",
  "status",
];
export const labels: Record<string, string> = Object.fromEntries([
  ...columns.map((c) => [c.key, c.label]),
  ["name", "نام محصول"],
]);
export const choices: Record<string, Array<[string, string]>> = {
  status: [
    ["published", "منتشرشده"],
    ["draft", "پیش‌نویس"],
    ["archived", "بایگانی"],
  ],
  offer_status: [
    ["active", "فعال"],
    ["inactive", "غیرفعال"],
    ["out_of_stock", "ناموجود"],
  ],
  visibility: [
    ["visible", "همه‌جا"],
    ["catalog", "فقط کاتالوگ"],
    ["search", "فقط جستجو"],
    ["hidden", "مخفی"],
  ],
};
export const fa = (value: number) => value.toLocaleString("fa-IR");
export const normalizeDigits = (value: string) =>
  value
    .replace(/[۰-۹٠-٩]/g, (c) =>
      String(
        "۰۱۲۳۴۵۶۷۸۹".includes(c)
          ? "۰۱۲۳۴۵۶۷۸۹".indexOf(c)
          : "٠١٢٣٤٥٦٧٨٩".indexOf(c),
      ),
    )
    .replace(/[,٬]/g, "");
export function offersFor(
  row: ProductRow,
): Array<Offer & { variantName: string }> {
  return (row.variants ?? []).flatMap((variant) =>
    (variant.offers ?? []).map((offer) => ({
      ...offer,
      variantName: variant.name,
    })),
  );
}
export function defaultTarget(row: ProductRow): Target {
  return {
    offerId: row.best_offer?.id ?? offersFor(row)[0]?.id ?? "",
    warehouseId: "",
  };
}
export function baseValue(
  row: ProductRow,
  key: string,
  target: Target,
): unknown {
  if (key === "category_id") return row.category?.id ?? null;
  if (key === "brand_id") return row.brand?.id ?? null;
  if (columns.find((c) => c.key === key)?.offer) {
    const offer = offersFor(row).find((o) => o.id === target.offerId);
    if (key === "offer_status") return offer?.status ?? "inactive";
    if (target.warehouseId && ["stock", "low_stock_threshold"].includes(key)) {
      const inventory = offer?.inventories?.find(
        (i) => i.warehouse_id === target.warehouseId,
      );
      return key === "stock"
        ? (inventory?.stock ?? 0)
        : (inventory?.low_stock_threshold ?? 0);
    }
    return offer
      ? (offer[key as keyof Offer] ?? (key === "compare_at_price" ? null : 0))
      : null;
  }
  return row[key as keyof ProductRow] ?? null;
}
export function targetFor(
  row: ProductRow,
  targets: Record<string, Target>,
  drafts: Drafts,
): Target {
  const target = targets[row.id] ?? defaultTarget(row);
  const changes = drafts[row.id]?.changes;
  return {
    offerId: String(changes?.offer_id ?? target.offerId),
    warehouseId: String(changes?.warehouse_id ?? target.warehouseId),
  };
}
export function changed(
  drafts: Drafts,
  row: ProductRow,
  key: string,
  value: unknown,
  target: Target,
): Drafts {
  const source = drafts[row.id]?.row ?? row;
  const changes = { ...drafts[row.id]?.changes };
  if (
    value === baseValue(source, key, target) ||
    (value == null && baseValue(source, key, target) == null)
  )
    delete changes[key];
  else changes[key] = value;
  const hasOffer = columns.some(
    (c) => c.offer && Object.hasOwn(changes, c.key),
  );
  if (hasOffer) {
    changes.offer_id = target.offerId;
    if (
      target.warehouseId &&
      (Object.hasOwn(changes, "stock") ||
        Object.hasOwn(changes, "low_stock_threshold"))
    )
      changes.warehouse_id = target.warehouseId;
    else delete changes.warehouse_id;
  } else {
    delete changes.offer_id;
    delete changes.warehouse_id;
  }
  const next = { ...drafts };
  if (!Object.keys(changes).length) delete next[row.id];
  else
    next[row.id] = {
      row: source,
      changes,
      revision: drafts[row.id]?.revision ?? row.bulk_revision ?? "",
    };
  return next;
}
export function payload(drafts: Drafts): BulkEditRow[] {
  return Object.entries(drafts).map(([id, draft]) => ({
    id,
    expected_revision: draft.revision,
    changes: draft.changes,
  }));
}
export function printable(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "روشن" : "خاموش";
  if (typeof value === "number") return fa(value);
  return (
    Object.values(choices)
      .flat()
      .find(([key]) => key === value)?.[1] ?? String(value)
  );
}
export function csvValue(value: unknown): string {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}
export function readNumeric(
  value: string,
  nullable = false,
): number | null | string {
  const cleaned = normalizeDigits(value).trim();
  if (cleaned === "") return nullable ? null : "";
  const number = Number(cleaned);
  return Number.isSafeInteger(number) && number >= 0 ? number : value;
}
