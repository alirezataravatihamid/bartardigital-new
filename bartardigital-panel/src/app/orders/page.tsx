"use client";

import { useRemoteData } from "@/lib/useRemoteData";

import { useState, useCallback } from "react";
import { order, orders, OrderRow, updateOrder } from "@/lib/api";
import { Icon } from "@/components/Icon";

const statusLabels: Record<string, string> = {
  pending_payment: "در انتظار پرداخت",
  processing: "در حال پردازش",
  shipped: "ارسال‌شده",
  completed: "تکمیل‌شده",
  cancelled: "لغوشده",
  refunded: "مرجوع‌شده",
};
const paymentLabels: Record<string, string> = {
  unpaid: "پرداخت‌نشده",
  pending: "در انتظار",
  paid: "پرداخت موفق",
  failed: "ناموفق",
  refunded: "بازگشت وجه",
};
const toman = (value: number) =>
  `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;

const emptyRemoteData: OrderRow[] = [];

export default function OrdersPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<OrderRow | null>(null);

  const [actionMessage, setToast] = useState("");

  const {
    data: rows,
    setData: setRows,
    loading,
    error: requestError,
  } = useRemoteData<OrderRow[]>(
    useCallback(
      () =>
        orders({ q: query, status, per_page: 50 }).then(
          (response) => response.data,
        ),
      [query, status],
    ),
    emptyRemoteData,
    "دریافت سفارش‌ها انجام نشد.",
    200,
  );
  const toast = actionMessage || requestError;

  async function open(id: string) {
    try {
      setSelected(await order(id));
    } catch {
      setToast("جزئیات سفارش دریافت نشد.");
    }
  }
  async function save(changes: Partial<OrderRow>) {
    if (!selected) return;
    try {
      const updated = await updateOrder(selected.id, changes);
      setSelected(updated);
      setRows((current) =>
        current.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item,
        ),
      );
      setToast("سفارش به‌روزرسانی شد.");
    } catch {
      setToast("به‌روزرسانی سفارش انجام نشد.");
    }
  }

  return (
    <div className="page wide">
      <div className="pageHead">
        <div>
          <small>عملیات سفارش</small>
          <h1>مدیریت سفارش‌ها</h1>
          <p>پیگیری پرداخت، آماده‌سازی، ارسال و کد رهگیری از یک بخش.</p>
        </div>
      </div>
      <div className="filters">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="شماره سفارش، نام یا موبایل…"
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(statusLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <section className="table tableScroll">
        <div className="tr orderTr th">
          <span>شماره</span>
          <span>مشتری</span>
          <span>مبلغ</span>
          <span>وضعیت</span>
          <span>پرداخت</span>
          <span>تاریخ</span>
          <span />
        </div>
        {loading ? (
          <div className="emptyState">
            <span className="spinner" /> در حال دریافت…
          </div>
        ) : (
          rows.map((item) => (
            <div className="tr orderTr" key={item.id}>
              <b>{item.number}</b>
              <span>
                {item.customer_name || "مهمان"}
                <small>{item.mobile || "—"}</small>
              </span>
              <span>{toman(item.grand_total)}</span>
              <span>{statusLabels[item.status] || item.status}</span>
              <span>
                {paymentLabels[item.payment_status] || item.payment_status}
              </span>
              <span>
                {new Date(item.created_at).toLocaleDateString("fa-IR")}
              </span>
              <button
                type="button"
                className="rowAction"
                onClick={() => open(item.id)}
              >
                جزئیات
              </button>
            </div>
          ))
        )}
        {!loading && !rows.length ? (
          <div className="emptyState">هنوز سفارشی وجود ندارد.</div>
        ) : null}
      </section>
      {selected ? (
        <div className="inlineEditorHost">
          <section className="editorSection inlineCrudForm widePanel">
            <div className="sectionTitleRow">
              <div>
                <small className="eyebrow">{selected.number}</small>
                <h3>جزئیات سفارش</h3>
              </div>
              <button
                className="iconButton"
                type="button"
                onClick={() => setSelected(null)}
                aria-label="بستن"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="detailGrid">
              <div>
                <b>مشتری</b>
                <p>
                  {selected.customer_name}
                  <br />
                  {selected.mobile}
                  <br />
                  {selected.email}
                </p>
              </div>
              <div>
                <b>مبلغ نهایی</b>
                <p>
                  {toman(selected.grand_total)}
                  <br />
                  تخفیف: {toman(selected.discount_total)}
                </p>
              </div>
              <label>
                وضعیت سفارش
                <select
                  value={selected.status}
                  onChange={(event) => save({ status: event.target.value })}
                >
                  {Object.entries(statusLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                وضعیت پرداخت
                <select
                  value={selected.payment_status}
                  onChange={(event) =>
                    save({ payment_status: event.target.value })
                  }
                >
                  {Object.entries(paymentLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                کد رهگیری
                <input
                  value={selected.tracking_code || ""}
                  onChange={(event) =>
                    setSelected({
                      ...selected,
                      tracking_code: event.target.value,
                    })
                  }
                  onBlur={() => save({ tracking_code: selected.tracking_code })}
                />
              </label>
              <label>
                یادداشت مدیر
                <textarea
                  value={selected.admin_note || ""}
                  onChange={(event) =>
                    setSelected({ ...selected, admin_note: event.target.value })
                  }
                  onBlur={() => save({ admin_note: selected.admin_note })}
                  rows={3}
                />
              </label>
            </div>
            <div className="table">
              <div className="tr th">
                <span>محصول</span>
                <span>تعداد</span>
                <span>قیمت</span>
                <span>جمع</span>
              </div>
              {selected.items?.map((item) => (
                <div className="tr" key={item.id}>
                  <span>
                    {item.product_name}
                    <small>
                      {item.variant_name} · {item.sku || "بدون SKU"}
                    </small>
                  </span>
                  <span>{item.quantity.toLocaleString("fa-IR")}</span>
                  <span>{toman(item.unit_price)}</span>
                  <span>{toman(item.line_total)}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
      {toast ? (
        <button type="button" className="toast" onClick={() => setToast("")}>
          {toast}
        </button>
      ) : null}
    </div>
  );
}
