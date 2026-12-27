"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ApiValidationError,
  adminProducts,
  type ProductRow,
  updateProduct,
} from "@/lib/api";
import { PersianDateTimePicker } from "@/components/PersianDateTimePicker";

const dt = (value?: string | null) => (value ? value.slice(0, 16) : "");
const isTimed = (row: ProductRow) =>
  Boolean(row.sale_countdown_enabled && row.sale_ends_at);
const activeNow = (row: ProductRow) => {
  const now = Date.now();
  const start = row.sale_starts_at ? new Date(row.sale_starts_at).getTime() : 0;
  const end = row.sale_ends_at
    ? new Date(row.sale_ends_at).getTime()
    : Number.POSITIVE_INFINITY;
  return Boolean(
    row.compare_at_price &&
      row.price &&
      row.compare_at_price > row.price &&
      start <= now &&
      end > now,
  );
};

export default function FlashSalePage() {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [form, setForm] = useState({
    sale_starts_at: "",
    sale_ends_at: "",
    sale_countdown_enabled: true,
    is_featured: true,
  });
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const load = () =>
    adminProducts({ per_page: 100 })
      .then((response) => setRows(response.data || []))
      .catch((error: unknown) =>
        setMessage(
          error instanceof Error ? error.message : "محصولات دریافت نشدند.",
        ),
      );
  useEffect(() => {
    void load();
  }, []);

  const visible = useMemo(
    () =>
      rows.filter(
        (row) =>
          !query.trim() ||
          `${row.name} ${row.sku || ""}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [rows, query],
  );
  const startEdit = (row: ProductRow) => {
    setEditing(row);
    setErrors({});
    setForm({
      sale_starts_at: dt(row.sale_starts_at),
      sale_ends_at: dt(row.sale_ends_at),
      sale_countdown_enabled: Boolean(row.sale_countdown_enabled),
      is_featured: Boolean(row.is_featured),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const save = async () => {
    if (!editing) return;
    setErrors({});
    try {
      await updateProduct(editing.id, {
        sale_starts_at: form.sale_starts_at || null,
        sale_ends_at: form.sale_ends_at || null,
        sale_countdown_enabled: form.sale_countdown_enabled,
        is_featured: form.is_featured,
      });
      setMessage("تنظیمات فروش ویژه ذخیره شد.");
      setEditing(null);
      await load();
    } catch (error) {
      if (error instanceof ApiValidationError) setErrors(error.errors || {});
      setMessage(
        error instanceof Error ? error.message : "ذخیره فروش ویژه انجام نشد.",
      );
    }
  };
  const clear = async (row: ProductRow) => {
    if (!confirm(`فروش ویژه «${row.name}» غیرفعال شود؟`)) return;
    await updateProduct(row.id, {
      sale_starts_at: null,
      sale_ends_at: null,
      sale_countdown_enabled: false,
      is_featured: false,
    });
    await load();
  };

  return (
    <div className="page">
      <div className="pageHead">
        <div>
          <small>فروش ویژه</small>
          <h1>فروش شگفت‌انگیز</h1>
          <p>
            فروش ویژه تایم‌دار با شمارنده یا تخفیف دائمی بدون شمارنده را برای هر
            محصول کنترل کنید.
          </p>
        </div>
      </div>
      {message ? (
        <button
          type="button"
          className="inlineNotice"
          onClick={() => setMessage("")}
        >
          {message}
        </button>
      ) : null}
      {editing ? (
        <section className="editorSection inlineCrudForm flashSaleEditor">
          <header>
            <div>
              <small>زمان‌بندی فروش</small>
              <h2>{editing.name}</h2>
              <p>
                برای حالت بدون تایمر، شمارنده را خاموش کنید. تاریخ پایان
                می‌تواند خالی بماند.
              </p>
            </div>
            <button
              className="secondary"
              type="button"
              onClick={() => setEditing(null)}
            >
              بستن فرم
            </button>
          </header>
          <div className="formGrid three">
            <label>
              شروع
              <PersianDateTimePicker
                className={errors.sale_starts_at ? "is-invalid" : ""}
                value={form.sale_starts_at}
                onChange={(value) =>
                  setForm({ ...form, sale_starts_at: value })
                }
              />
              {errors.sale_starts_at ? (
                <span className="invalid-feedback">
                  {errors.sale_starts_at[0]}
                </span>
              ) : null}
            </label>
            <label>
              پایان
              <PersianDateTimePicker
                className={errors.sale_ends_at ? "is-invalid" : ""}
                value={form.sale_ends_at}
                onChange={(value) => setForm({ ...form, sale_ends_at: value })}
              />
              {errors.sale_ends_at ? (
                <span className="invalid-feedback">
                  {errors.sale_ends_at[0]}
                </span>
              ) : null}
            </label>
            <label className="switchRow">
              <input
                type="checkbox"
                checked={form.sale_countdown_enabled}
                onChange={(e) =>
                  setForm({ ...form, sale_countdown_enabled: e.target.checked })
                }
              />
              <span>
                <b>نمایش شمارنده</b>
                <small>مانند شگفت‌انگیز زمان‌دار</small>
              </span>
            </label>
            <label className="switchRow">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) =>
                  setForm({ ...form, is_featured: e.target.checked })
                }
              />
              <span>
                <b>نمایش در بخش ویژه</b>
                <small>در ریل‌های صفحه اصلی</small>
              </span>
            </label>
          </div>
          <button className="primary" type="button" onClick={() => void save()}>
            ذخیره فروش ویژه
          </button>
        </section>
      ) : null}
      <section className="editorSection">
        <header>
          <div>
            <small>محصولات</small>
            <h2>محصولات قابل کمپین</h2>
          </div>
          <input
            className="compactSearch"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی نام یا SKU…"
          />
        </header>
        <div className="flashSaleGrid">
          {visible.map((row) => (
            <article
              key={row.id}
              className={`flashSaleCard ${activeNow(row) ? "active" : ""}`}
            >
              <div className="flashThumb">
                {row.thumbnail_path ? (
                  <img
                    loading="lazy"
                    decoding="async"
                    src={row.thumbnail_path}
                    alt={row.name}
                  />
                ) : (
                  <span>BD</span>
                )}
              </div>
              <div className="flashInfo">
                <small>{row.category?.name || "بدون دسته"}</small>
                <h3>{row.name}</h3>
                <div className="flashMeta">
                  <span>
                    {row.compare_at_price &&
                    row.price &&
                    row.compare_at_price > row.price
                      ? `${Math.round((1 - row.price / row.compare_at_price) * 100).toLocaleString("fa-IR")}٪ تخفیف`
                      : "قیمت تخفیفی روی پیشنهاد محصول تنظیم نشده"}
                  </span>
                  <em>
                    {isTimed(row)
                      ? "تایم‌دار"
                      : row.sale_ends_at || row.sale_starts_at
                        ? "بدون شمارنده"
                        : "بدون کمپین"}
                  </em>
                </div>
                {row.sale_ends_at ? (
                  <small>
                    پایان: {new Date(row.sale_ends_at).toLocaleString("fa-IR")}
                  </small>
                ) : null}
              </div>
              <div className="flashActions">
                <button
                  className="primary"
                  type="button"
                  onClick={() => startEdit(row)}
                >
                  تنظیم
                </button>
                {row.sale_starts_at || row.sale_ends_at || row.is_featured ? (
                  <button
                    className="secondary dangerAction"
                    type="button"
                    onClick={() => void clear(row)}
                  >
                    غیرفعال
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
