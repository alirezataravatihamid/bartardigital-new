"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useRemoteData } from "@/lib/useRemoteData";
import { Icon } from "@/components/Icon";
import {
  adminProducts,
  bulkUpdateProducts,
  deleteProduct,
  downloadProductsExport,
  forceDeleteProduct,
  restoreProduct,
  type ProductRow,
  type Paginated,
} from "@/lib/api";

const statuses: Record<string, string> = {
  published: "منتشرشده",
  draft: "پیش‌نویس",
  archived: "بایگانی",
};

const money = (value?: number | null) =>
  value == null ? "—" : `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;

type ViewMode = "active" | "trash";
const initialProducts: Paginated<ProductRow> = {
  data: [],
  meta: { total: 0, last_page: 1 },
};

export default function ProductsPage() {
  const storefrontUrl = (
    process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [view, setView] = useState<ViewMode>("active");
  const scope = `${query}:${status}:${view}:${page}:${perPage}`;
  const [selection, setSelection] = useState<{ scope: string; ids: string[] }>({
    scope,
    ids: [],
  });
  const selected = selection.scope === scope ? selection.ids : [];
  const setSelected = (value: React.SetStateAction<string[]>) =>
    setSelection({
      scope,
      ids: typeof value === "function" ? value(selected) : value,
    });
  const [message, setMessage] = useState("");

  const { data, loading, error, reload } = useRemoteData(
    useCallback(
      () =>
        adminProducts({
          q: query,
          status: view === "trash" ? undefined : status,
          trash: view === "trash" ? "only" : undefined,
          page,
          per_page: perPage,
        }),
      [query, status, view, page, perPage],
    ),
    initialProducts,
    "دریافت محصولات انجام نشد.",
    250,
  );
  const rows = data.data;
  const visible = rows;
  const lastPage = data.meta?.last_page || 1;
  const total = data.meta?.total || 0;

  async function mutate(operation: () => Promise<unknown>, success: string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await operation();
      setSelected([]);
      setMessage(success);
      reload();
    } catch (reason) {
      setMessage(
        reason instanceof Error ? reason.message : "عملیات انجام نشد.",
      );
    } finally {
      setBusy(false);
    }
  }

  const allVisibleSelected =
    visible.length > 0 && selected.length === visible.length;

  async function remove(row: ProductRow) {
    if (!window.confirm(`محصول «${row.name}» به سطل زباله منتقل شود؟`)) return;
    await mutate(() => deleteProduct(row.id), "محصول به سطل زباله منتقل شد.");
  }

  async function restore(row: ProductRow) {
    await mutate(() => restoreProduct(row.id), "محصول بازیابی شد.");
  }

  async function destroy(row: ProductRow) {
    if (
      !window.confirm(
        `«${row.name}» برای همیشه حذف شود؟ این عملیات قابل بازگشت نیست.`,
      )
    )
      return;
    await mutate(() => forceDeleteProduct(row.id), "محصول برای همیشه حذف شد.");
  }

  async function bulk(statusValue: string) {
    if (!selected.length) return;
    await mutate(
      () => bulkUpdateProducts(selected, { status: statusValue }),
      "عملیات گروهی انجام شد.",
    );
  }

  async function exportRows() {
    const result = await downloadProductsExport({
      q: query,
      status: view === "active" ? status : undefined,
    });
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `products.${result.extension}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page wide catalogV4">
      <div className="pageHead">
        <div>
          <small>کاتالوگ فروشگاه</small>
          <h1>محصولات</h1>
        </div>
        <div className="pageActions">
          <Link className="secondary" href="/products/bulk-editor">
            ویرایش گروهی
          </Link>
          <button
            type="button"
            className="secondary"
            onClick={() =>
              void exportRows().catch((reason: unknown) =>
                setMessage(
                  reason instanceof Error
                    ? reason.message
                    : "دریافت خروجی انجام نشد.",
                ),
              )
            }
          >
            <Icon name="download" /> خروجی
          </button>
          <Link className="primary" href="/products/new">
            <Icon name="plus" /> افزودن محصول
          </Link>
        </div>
      </div>

      {message || error ? (
        <button
          type="button"
          className="inlineNotice"
          onClick={() => {
            setMessage("");
            if (error) reload();
          }}
        >
          {message || error}
        </button>
      ) : null}

      <div className="contentViewTabs" aria-label="نمای محصولات">
        <button
          type="button"
          className={view === "active" ? "active" : ""}
          onClick={() => {
            setPage(1);
            setView("active");
          }}
        >
          محصولات
        </button>
        <button
          type="button"
          className={view === "trash" ? "active" : ""}
          onClick={() => {
            setPage(1);
            setView("trash");
          }}
        >
          سطل زباله
        </button>
      </div>

      <section className="catalogSummary" aria-label="خلاصه کاتالوگ">
        <div>
          <small>محصولات این جستجو</small>
          <strong>{total.toLocaleString("fa-IR")}</strong>
        </div>
        <div>
          <small>منتشرشده در این صفحه</small>
          <strong>
            {rows
              .filter((row) => row.status === "published")
              .length.toLocaleString("fa-IR")}
          </strong>
        </div>
        <div>
          <small>فروش ویژه در این صفحه</small>
          <strong>
            {rows
              .filter(
                (row) =>
                  row.compare_at_price &&
                  row.price &&
                  row.compare_at_price > row.price,
              )
              .length.toLocaleString("fa-IR")}
          </strong>
        </div>
        <div>
          <small>کم‌موجود در این صفحه</small>
          <strong>
            {rows
              .filter((row) => (row.stock || 0) <= 3)
              .length.toLocaleString("fa-IR")}
          </strong>
        </div>
      </section>

      <div className="filters enterpriseFilters">
        <input
          value={query}
          onChange={(event) => {
            setPage(1);
            setQuery(event.target.value);
          }}
          placeholder="جستجو در نام یا SKU"
          aria-label="جستجوی محصولات"
        />
        {view === "active" ? (
          <select
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            aria-label="وضعیت محصول"
          >
            <option value="">همه وضعیت‌ها</option>
            {Object.entries(statuses).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        ) : (
          <span className="trashHint">محصولات حذف‌شده</span>
        )}
        {selected.length > 0 && view === "active" ? (
          <>
            <span>{selected.length.toLocaleString("fa-IR")} انتخاب</span>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => void bulk("published")}
            >
              انتشار
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => void bulk("draft")}
            >
              پیش‌نویس
            </button>
          </>
        ) : null}
      </div>

      <section className="table productTable" aria-label="فهرست محصولات">
        <div className="tr productTr th">
          <span>
            <input
              type="checkbox"
              aria-label="انتخاب همه"
              checked={allVisibleSelected}
              onChange={(event) =>
                setSelected(
                  event.target.checked ? visible.map((row) => row.id) : [],
                )
              }
            />
          </span>
          <span>محصول</span>
          <span>کاتالوگ</span>
          <span>قیمت</span>
          <span>انبار</span>
          <span>وضعیت</span>
          <span>عملیات</span>
        </div>

        {loading
          ? Array.from({ length: 7 }).map((_, index) => (
              <div className="tr productTr tableSkeleton" key={index}>
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            ))
          : visible.map((row) => (
              <div className="tr productTr" key={row.id}>
                <span>
                  <input
                    type="checkbox"
                    aria-label={`انتخاب ${row.name}`}
                    checked={selected.includes(row.id)}
                    onChange={(event) =>
                      setSelected((current) =>
                        event.target.checked
                          ? [...current, row.id]
                          : current.filter((id) => id !== row.id),
                      )
                    }
                  />
                </span>

                <span className="productCell">
                  {row.thumbnail_path ? (
                    <img
                      loading="lazy"
                      decoding="async"
                      src={row.thumbnail_path}
                      alt=""
                    />
                  ) : (
                    <i>BD</i>
                  )}
                  <span>
                    <b>{row.name}</b>
                    <small>
                      {row.sku || "بدون SKU"} · /{row.slug}
                    </small>
                  </span>
                </span>

                <span data-label="کاتالوگ">
                  <b>{row.category?.name || "بدون دسته"}</b>
                  <small>{row.brand?.name || "بدون برند"}</small>
                </span>
                <span data-label="قیمت">
                  <b>{money(row.price)}</b>
                  {row.compare_at_price ? (
                    <small className="strike">
                      {money(row.compare_at_price)}
                    </small>
                  ) : null}
                </span>
                <span data-label="انبار">
                  <b>{(row.stock || 0).toLocaleString("fa-IR")}</b>
                  <small>
                    {row.variants?.length || 0} تنوع · {row.seller_count || 0}{" "}
                    فروشنده
                  </small>
                </span>
                <span data-label="وضعیت">
                  <em className={`statusBadge ${row.status}`}>
                    {view === "trash"
                      ? "حذف‌شده"
                      : statuses[row.status] || row.status}
                  </em>
                </span>

                <span className="rowActions" data-label="عملیات">
                  {view === "active" ? (
                    <>
                      <Link
                        className="rowAction"
                        href={`/products/${row.id}/edit`}
                      >
                        ویرایش
                      </Link>
                      <a
                        className="rowAction"
                        href={`${storefrontUrl}/product/${encodeURIComponent(row.slug)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        نمایش
                      </a>
                      <button
                        type="button"
                        className="rowAction dangerAction"
                        disabled={busy}
                        onClick={() => void remove(row)}
                      >
                        حذف
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="rowAction"
                        disabled={busy}
                        onClick={() => void restore(row)}
                      >
                        بازیابی
                      </button>
                      <button
                        type="button"
                        className="rowAction dangerAction"
                        disabled={busy}
                        onClick={() => void destroy(row)}
                      >
                        حذف دائمی
                      </button>
                    </>
                  )}
                </span>
              </div>
            ))}

        {!loading && !visible.length ? (
          <div className="emptyState">
            <b>{view === "trash" ? "سطل زباله خالی است" : "محصولی پیدا نشد"}</b>
            <p>
              {view === "trash"
                ? "محصول حذف‌شده‌ای وجود ندارد."
                : "عبارت جستجو یا فیلتر را تغییر دهید."}
            </p>
          </div>
        ) : null}
      </section>
      <nav className="bulkPagination" aria-label="صفحه‌بندی محصولات">
        <span>
          {total.toLocaleString("fa-IR")} محصول · صفحه{" "}
          {page.toLocaleString("fa-IR")} از {lastPage.toLocaleString("fa-IR")}
        </span>
        <label>
          تعداد در صفحه
          <select
            value={perPage}
            onChange={(event) => {
              setPage(1);
              setPerPage(Number(event.target.value));
            }}
          >
            {[25, 50, 100].map((count) => (
              <option key={count} value={count}>
                {count.toLocaleString("fa-IR")}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="secondary"
          disabled={page <= 1 || loading}
          onClick={() => setPage(1)}
        >
          اول
        </button>
        <button
          type="button"
          className="secondary"
          disabled={page <= 1 || loading}
          onClick={() => setPage((value) => value - 1)}
        >
          قبلی
        </button>
        <button
          type="button"
          className="secondary"
          disabled={page >= lastPage || loading}
          onClick={() => setPage((value) => value + 1)}
        >
          بعدی
        </button>
        <button
          type="button"
          className="secondary"
          disabled={page >= lastPage || loading}
          onClick={() => setPage(lastPage)}
        >
          آخر
        </button>
      </nav>
    </div>
  );
}
