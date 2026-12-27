"use client";

import { useRemoteData } from "@/lib/useRemoteData";

import Link from "next/link";
import { useState, useCallback } from "react";
import { CustomerRow, customers, updateCustomer } from "@/lib/api";

const money = (value: number) =>
  `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;

const emptyRemoteData: CustomerRow[] = [];

export default function CustomersPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  const [actionMessage, setToast] = useState("");

  const {
    data: rows,
    setData: setRows,
    loading,
    error: requestError,
  } = useRemoteData<CustomerRow[]>(
    useCallback(
      () =>
        customers({ q: query, status, per_page: 100 }).then(
          (response) => response.data,
        ),
      [query, status],
    ),
    emptyRemoteData,
    "دریافت مشتریان انجام نشد.",
    200,
  );
  const toast = actionMessage || requestError;

  async function toggle(row: CustomerRow) {
    try {
      const updated = await updateCustomer(row.id, {
        is_active: !row.is_active,
      });
      setRows((current) =>
        current.map((item) =>
          item.id === row.id ? { ...item, ...updated } : item,
        ),
      );
      setToast(
        updated.is_active ? "حساب مشتری فعال شد." : "حساب مشتری غیرفعال شد.",
      );
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : "تغییر وضعیت انجام نشد.",
      );
    }
  }

  return (
    <div className="page wide">
      <div className="pageHead">
        <div>
          <small>مدیریت مشتریان</small>
          <h1>مدیریت مشتریان</h1>
          <p>حساب‌ها، تعداد سفارش، مجموع خرید و وضعیت دسترسی مشتری.</p>
        </div>
      </div>
      <div className="filters">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="نام، موبایل یا ایمیل…"
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">همه حساب‌ها</option>
          <option value="active">فعال</option>
          <option value="inactive">غیرفعال</option>
        </select>
      </div>
      <section className="table tableScroll">
        <div className="tr customerTr th">
          <span>مشتری</span>
          <span>تماس</span>
          <span>سفارش‌ها</span>
          <span>مجموع خرید</span>
          <span>عضویت</span>
          <span>وضعیت</span>
        </div>
        {loading ? (
          <div className="emptyState">
            <span className="spinner" /> در حال دریافت…
          </div>
        ) : (
          rows.map((row) => (
            <div className="tr customerTr" key={row.id}>
              <span>
                <b>{row.name}</b>
                <small>{row.id}</small>
              </span>
              <span>
                {row.mobile || "—"}
                <small>{row.email || ""}</small>
              </span>
              <span>{row.orders_count.toLocaleString("fa-IR")}</span>
              <span>{money(row.total_spent)}</span>
              <span>
                {row.created_at
                  ? new Date(row.created_at).toLocaleDateString("fa-IR")
                  : "—"}
              </span>
              <span>
                <em
                  className={`statusBadge ${row.is_active ? "published" : "archived"}`}
                >
                  {row.is_active ? "فعال" : "غیرفعال"}
                </em>{" "}
                <Link
                  className="rowAction"
                  href={`/customers/${row.id}/wallet`}
                >
                  کیف پول
                </Link>{" "}
                <button
                  type="button"
                  className="rowAction"
                  onClick={() => toggle(row)}
                >
                  {row.is_active ? "غیرفعال‌سازی" : "فعال‌سازی"}
                </button>
              </span>
            </div>
          ))
        )}
        {!loading && !rows.length ? (
          <div className="emptyState">هنوز مشتری‌ای ثبت نشده است.</div>
        ) : null}
      </section>
      {toast ? (
        <button type="button" className="toast" onClick={() => setToast("")}>
          {toast}
        </button>
      ) : null}
    </div>
  );
}
