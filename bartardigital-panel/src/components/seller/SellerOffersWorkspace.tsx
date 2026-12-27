"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  sellerOffers,
  updateSellerOffer,
  type SellerOfferRow,
} from "@/lib/api";
import { Icon } from "@/components/Icon";
import { money, statusLabel, statusTone } from "@/lib/status";
import { normalizeDigits, csvValue } from "@/features/bulk-editor/model";

type Changes = Partial<
  Pick<
    SellerOfferRow,
    | "price"
    | "stock"
    | "compare_at_price"
    | "warranty"
    | "status"
    | "low_stock_threshold"
  >
>;
interface Draft {
  row: SellerOfferRow;
  changes: Changes;
}
export function SellerOffersWorkspace({
  pricingOnly = false,
  initialOfferId = "",
}: {
  pricingOnly?: boolean;
  initialOfferId?: string;
}) {
  const [rows, setRows] = useState<SellerOfferRow[]>([]),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1),
    [total, setTotal] = useState(0),
    [lastPage, setLastPage] = useState(1);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({}),
    [selected, setSelected] = useState<string[]>([]),
    [percent, setPercent] = useState("");
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [refresh, setRefresh] = useState(0);
  const [focusedId, setFocusedId] = useState(initialOfferId);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      sellerOffers({ q: query, status, page, per_page: 25, id: focusedId })
        .then((result) => {
          if (active) {
            setRows(result.data);
            setTotal(result.meta?.total ?? result.data.length);
            setLastPage(result.meta?.last_page ?? 1);
          }
        })
        .catch((error) => {
          if (active)
            setMessage(
              error instanceof Error
                ? error.message
                : "دریافت محصولات انجام نشد.",
            );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, status, page, refresh, focusedId]);
  const dirtyCount = Object.keys(drafts).length;
  useEffect(() => {
    if (!dirtyCount) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const navigation = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest(
        "a[href]",
      ) as HTMLAnchorElement | null;
      if (
        anchor &&
        anchor.target !== "_blank" &&
        anchor.origin === location.origin &&
        anchor.pathname !== location.pathname &&
        !window.confirm("تغییرات ذخیره نشده دارید. از این صفحه خارج شوید؟")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", handler);
    document.addEventListener("click", navigation, true);
    return () => {
      window.removeEventListener("beforeunload", handler);
      document.removeEventListener("click", navigation, true);
    };
  }, [dirtyCount]);
  function edit(row: SellerOfferRow, field: keyof Changes, value: unknown) {
    setDrafts((current) => {
      const original = current[row.id]?.row ?? row,
        changes = { ...current[row.id]?.changes, [field]: value };
      if (original[field] === value) delete changes[field];
      const next = { ...current };
      if (Object.keys(changes).length)
        next[row.id] = { row: original, changes };
      else delete next[row.id];
      return next;
    });
    setErrors((current) => {
      const next = { ...current };
      delete next[row.id];
      return next;
    });
  }
  function numeric(
    row: SellerOfferRow,
    key: "price" | "stock" | "compare_at_price" | "low_stock_threshold",
    input: string,
  ) {
    const cleaned = normalizeDigits(input);
    if (!cleaned && key === "compare_at_price") {
      edit(row, key, null);
      return;
    }
    if (!cleaned) {
      edit(row, key, "");
      return;
    }
    if (/^\d+$/.test(cleaned) && Number.isSafeInteger(Number(cleaned)))
      edit(row, key, Number(cleaned));
  }
  function value(row: SellerOfferRow, key: keyof Changes) {
    return Object.hasOwn(drafts[row.id]?.changes ?? {}, key)
      ? drafts[row.id].changes[key]
      : row[key];
  }
  function applyPercent() {
    const adjustment = Number(normalizeDigits(percent));
    if (!Number.isFinite(adjustment) || adjustment <= -100) {
      setMessage("درصد معتبر، بزرگ‌تر از منفی ۱۰۰ وارد کنید.");
      return;
    }
    rows
      .filter((row) => selected.includes(row.id))
      .forEach((row) =>
        edit(
          row,
          "price",
          Math.max(
            0,
            Math.round(Number(value(row, "price")) * (1 + adjustment / 100)),
          ),
        ),
      );
  }
  async function save() {
    setBusy(true);
    setMessage("");
    let saved = 0;
    const failed: Record<string, string> = {};
    for (const [id, draft] of Object.entries(drafts)) {
      try {
        const result = await updateSellerOffer(id, {
          ...draft.changes,
          expected_revision: draft.row.revision,
        });
        setRows((current) =>
          current.map((row) => (row.id === id ? result : row)),
        );
        setDrafts((current) => {
          const next = { ...current };
          delete next[id];
          return next;
        });
        saved++;
      } catch (error) {
        failed[id] =
          error instanceof Error ? error.message : "ذخیره انجام نشد.";
      }
    }
    setErrors(failed);
    setMessage(
      `${saved.toLocaleString("fa-IR")} کالا ذخیره شد${Object.keys(failed).length ? `؛ ${Object.keys(failed).length.toLocaleString("fa-IR")} ردیف نیاز به بررسی دارد` : ""}.`,
    );
    setBusy(false);
  }
  function csv() {
    const lines = [
      ["شناسه", "محصول", "تنوع", "قیمت", "موجودی قابل فروش", "رزرو", "وضعیت"],
      ...rows.map((row) => [
        row.id,
        row.product.name,
        row.variant.name,
        value(row, "price"),
        value(row, "stock"),
        row.reserved_stock ?? 0,
        value(row, "status"),
      ]),
    ];
    const blob = new Blob(
      [
        "\ufeff" +
          lines.map((line) => line.map(csvValue).join(",")).join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob),
      anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "seller-products.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="page wide sellerOffersWorkspace">
      <div className="workspaceWelcome">
        <div>
          <span className="workspaceEyebrow">فروشگاه من</span>
          <h1>
            {pricingOnly ? "مدیریت قیمت کالاها" : "قیمت و پیشنهادهای فروش"}
          </h1>
          <p>قیمت و موجودی کالاها را در همین جدول ویرایش و ثبت کنید.</p>
        </div>
        <Link href="/seller/products?tab=catalog" className="primary">
          <Icon name="plus" />
          افزودن کالا
        </Link>
      </div>
      <div className="sellerOfferIntro">
        <div>
          <Icon name="products" />
          <span>
            <strong>{total.toLocaleString("fa-IR")}</strong> پیشنهاد فروش
          </span>
        </div>
        <span>مبالغ به تومان · موجودی قابل فروش جدا از رزرو سفارش‌هاست.</span>
      </div>
      {message ? (
        <div className="bulkNotice" role="status">
          {message}
        </div>
      ) : null}
      <section className="workspaceCard">
        <div className="sellerListToolbar">
          <label className="sellerListSearch">
            <Icon name="search" />
            <input
              aria-label="جستجوی محصول"
              value={query}
              placeholder="جستجوی نام یا شناسه کالا"
              onChange={(e) => {
                setQuery(e.target.value);
                setFocusedId("");
                setPage(1);
              }}
            />
          </label>
          <button
            type="button"
            className="secondary"
            onClick={csv}
            disabled={!rows.length}
          >
            <Icon name="reports" />
            خروجی
          </button>
          <button
            className="secondary"
            type="button"
            disabled={busy}
            onClick={() => setRefresh((v) => v + 1)}
            aria-label="تازه‌سازی"
          >
            <Icon name="refresh" />
          </button>
        </div>
        <div
          className="sellerListTabs"
          role="group"
          aria-label="فیلتر وضعیت کالا"
        >
          {[
            ["", "همه کالاها"],
            ["active", "فعال"],
            ["out_of_stock", "ناموجود"],
            ["inactive", "غیرفعال"],
          ].map(([key, label]) => (
            <button
              type="button"
              className={status === key ? "active" : ""}
              key={key}
              onClick={() => {
                setStatus(key);
                setPage(1);
                setSelected([]);
                setFocusedId("");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {selected.length ? (
          <div className="sellerSelectionBar">
            <span>
              {selected.length.toLocaleString("fa-IR")} کالا انتخاب‌شده
            </span>
            <input
              aria-label="درصد تغییر قیمت"
              inputMode="decimal"
              placeholder="درصد تغییر قیمت"
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
            />
            <button
              type="button"
              className="secondary"
              onClick={applyPercent}
              disabled={busy || !percent}
            >
              محاسبه قیمت
            </button>
            <button
              type="button"
              className="textButton"
              onClick={() => setSelected([])}
            >
              لغو انتخاب
            </button>
          </div>
        ) : null}
        <div className="sellerOfferTableWrap">
          <table className="sellerOfferTable" aria-busy={loading || busy}>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="انتخاب این صفحه"
                    checked={
                      rows.length > 0 &&
                      rows.every((row) => selected.includes(row.id))
                    }
                    onChange={(e) =>
                      setSelected(
                        e.target.checked ? rows.map((row) => row.id) : [],
                      )
                    }
                  />
                </th>
                <th>محصول / تنوع</th>
                <th>قیمت فروش</th>
                <th>قیمت قبل از تخفیف</th>
                {!pricingOnly ? (
                  <>
                    <th>قابل فروش / رزرو</th>
                    <th>حد هشدار</th>
                  </>
                ) : null}
                <th>وضعیت</th>
                <th>ویرایش</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={drafts[row.id] ? "modified" : ""}>
                  <td data-label="انتخاب">
                    <input
                      aria-label={`انتخاب ${row.product.name}`}
                      type="checkbox"
                      checked={selected.includes(row.id)}
                      onChange={() =>
                        setSelected((current) =>
                          current.includes(row.id)
                            ? current.filter((id) => id !== row.id)
                            : [...current, row.id],
                        )
                      }
                    />
                  </td>
                  <td data-label="محصول">
                    <div className="sellerOfferProduct">
                      {row.product.thumbnail_path ? (
                        <img
                          src={row.product.thumbnail_path}
                          alt=""
                          width={46}
                          height={46}
                          loading="lazy"
                        />
                      ) : null}
                      <div>
                        <b>{row.product.name}</b>
                        <small>
                          {row.variant.name} ·{" "}
                          <bdi>{row.seller_sku || row.variant.sku}</bdi>
                        </small>
                      </div>
                    </div>
                    {errors[row.id] ? (
                      <p className="bulkRowError" role="alert">
                        {errors[row.id]}
                      </p>
                    ) : null}
                  </td>
                  <td data-label="قیمت فروش">
                    <input
                      aria-label={`قیمت ${row.product.name}`}
                      dir="ltr"
                      inputMode="numeric"
                      value={String(value(row, "price") ?? "")}
                      disabled={busy}
                      onChange={(e) => numeric(row, "price", e.target.value)}
                    />
                    <small>{money(Number(value(row, "price") || 0))}</small>
                  </td>
                  <td data-label="قیمت قبل از تخفیف">
                    <input
                      aria-label={`قیمت قبل از تخفیف ${row.product.name}`}
                      dir="ltr"
                      inputMode="numeric"
                      value={String(value(row, "compare_at_price") ?? "")}
                      disabled={busy}
                      onChange={(e) =>
                        numeric(row, "compare_at_price", e.target.value)
                      }
                    />
                  </td>
                  {!pricingOnly ? (
                    <>
                      <td data-label="موجودی قابل فروش">
                        <input
                          aria-label={`موجودی ${row.product.name}`}
                          inputMode="numeric"
                          value={String(value(row, "stock") ?? "")}
                          disabled={busy}
                          onChange={(e) =>
                            numeric(row, "stock", e.target.value)
                          }
                        />
                        <small>
                          {(row.reserved_stock ?? 0).toLocaleString("fa-IR")}{" "}
                          عدد رزرو
                        </small>
                      </td>
                      <td data-label="حد هشدار">
                        <input
                          aria-label={`حد هشدار ${row.product.name}`}
                          inputMode="numeric"
                          value={String(
                            value(row, "low_stock_threshold") ?? "",
                          )}
                          disabled={busy}
                          onChange={(e) =>
                            numeric(row, "low_stock_threshold", e.target.value)
                          }
                        />
                      </td>
                    </>
                  ) : null}
                  <td data-label="وضعیت">
                    <select
                      aria-label={`وضعیت ${row.product.name}`}
                      value={value(row, "status") as string}
                      disabled={busy}
                      onChange={(e) => edit(row, "status", e.target.value)}
                    >
                      {["active", "inactive", "out_of_stock"].map((key) => (
                        <option value={key} key={key}>
                          {statusLabel(key)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td data-label="تغییرات">
                    {drafts[row.id] ? (
                      <button
                        type="button"
                        className="textButton"
                        disabled={busy}
                        onClick={() =>
                          setDrafts((current) => {
                            const next = { ...current };
                            delete next[row.id];
                            return next;
                          })
                        }
                      >
                        لغو ردیف
                      </button>
                    ) : (
                      <span
                        className={`workspaceBadge ${statusTone(row.status)}`}
                      >
                        {statusLabel(row.status)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length ? (
            <div className="workspaceEmpty">
              {loading
                ? "در حال دریافت کالاها…"
                : "کالایی با این مشخصات پیدا نشد."}
            </div>
          ) : null}
        </div>
        <div className="sellerListPagination">
          <span>
            صفحه {page.toLocaleString("fa-IR")} از{" "}
            {lastPage.toLocaleString("fa-IR")}
          </span>
          <button
            type="button"
            className="secondary"
            disabled={page <= 1 || loading}
            onClick={() => {
              setPage((p) => p - 1);
              setSelected([]);
            }}
          >
            قبلی
          </button>
          <button
            type="button"
            className="secondary"
            disabled={page >= lastPage || loading}
            onClick={() => {
              setPage((p) => p + 1);
              setSelected([]);
            }}
          >
            بعدی
          </button>
        </div>
      </section>
      {dirtyCount ? (
        <div className="sellerEditDock">
          <div>
            <strong>
              {dirtyCount.toLocaleString("fa-IR")} کالا تغییر کرده
            </strong>
            <small>تغییرات بعد از ثبت در فروشگاه اعمال می‌شوند.</small>
          </div>
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => void save()}
          >
            {busy ? "در حال ذخیره…" : "ثبت تغییرات"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
