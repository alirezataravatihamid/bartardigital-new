"use client";

import { useRemoteData } from "@/lib/useRemoteData";

import Link from "next/link";
import { useState, useCallback } from "react";
import { adminContents, ContentRow } from "@/lib/api";

const labels: Record<string, string> = {
  draft: "پیش‌نویس",
  pending_review: "در انتظار بررسی",
  published: "منتشرشده",
  scheduled: "زمان‌بندی‌شده",
  archived: "بایگانی",
};

const emptyRemoteData: ContentRow[] = [];

export default function PagesPage() {
  const [query, setQuery] = useState("");

  const {
    data: rows,
    loading,
    error: requestError,
  } = useRemoteData<ContentRow[]>(
    useCallback(
      () =>
        adminContents({ type: "page", q: query, per_page: 100 }).then(
          (response) => response.data,
        ),
      [query],
    ),
    emptyRemoteData,
    "دریافت برگه‌ها انجام نشد.",
    200,
  );
  const message = requestError;
  return (
    <div className="page">
      <div className="pageHead">
        <div>
          <small>برگه‌ها</small>
          <h1>برگه‌ها</h1>
          <p>صفحات ثابت مانند درباره ما، تماس، قوانین و پرسش‌های متداول.</p>
        </div>
        <Link className="primary" href="/content/pages/new">
          افزودن برگه
        </Link>
      </div>
      <div className="filters">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="جستجو در برگه‌ها…"
        />
      </div>
      {message ? <p className="formError">{message}</p> : null}
      <section className="table">
        <div className="tr th">
          <span>عنوان</span>
          <span>نامک</span>
          <span>وضعیت</span>
          <span>آخرین تغییر</span>
        </div>
        {rows.map((row) => (
          <div className="tr" key={row.id}>
            <span>
              <Link href={`/content/pages/${row.id}`}>{row.title}</Link>
            </span>
            <code>{row.slug}</code>
            <span>{labels[row.status] || row.status}</span>
            <span>
              {row.updated_at
                ? new Date(row.updated_at).toLocaleDateString("fa-IR")
                : "—"}
            </span>
          </div>
        ))}
        {loading ? <div className="emptyState">در حال دریافت…</div> : null}
        {!loading && !rows.length ? (
          <div className="emptyState">هنوز برگه‌ای ساخته نشده است.</div>
        ) : null}
      </section>
    </div>
  );
}
