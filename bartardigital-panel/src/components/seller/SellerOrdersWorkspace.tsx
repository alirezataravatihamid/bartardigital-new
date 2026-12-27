"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { sellerOrders, type SellerOrderRow } from "@/lib/api";
import { Icon } from "@/components/Icon";
import { money, faDate, statusLabel, statusTone } from "@/lib/status";

export function SellerOrdersWorkspace({
  initialQuery = "",
  initialStatus = "",
}: {
  initialQuery?: string;
  initialStatus?: string;
}) {
  const [rows, setRows] = useState<SellerOrderRow[]>([]),
    [query, setQuery] = useState(initialQuery),
    [status, setStatus] = useState(initialStatus),
    [page, setPage] = useState(1),
    [total, setTotal] = useState(0),
    [lastPage, setLastPage] = useState(1),
    [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      sellerOrders({ q: query, status, page, per_page: 20 })
        .then((result) => {
          if (active) {
            setRows(result.data);
            setTotal(result.meta?.total ?? result.data.length);
            setLastPage(result.meta?.last_page ?? 1);
            setError("");
          }
        })
        .catch((reason) => {
          if (active)
            setError(
              reason instanceof Error
                ? reason.message
                : "دریافت سفارش‌ها انجام نشد.",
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
  }, [query, status, page, refresh]);
  return (
    <div className="page wide sellerOrdersWorkspace">
      <div className="workspaceWelcome">
        <div>
          <span className="workspaceEyebrow">عملیات فروشگاه</span>
          <h1>سفارش‌های من</h1>
          <p>اقلام فروشگاه خودتان را بررسی و برای ارسال آماده کنید.</p>
        </div>
        <Link href="/seller/shipments" className="primary">
          <Icon name="shipping" />
          مدیریت ارسال‌ها
        </Link>
      </div>
      {error ? (
        <div className="bulkNotice error" role="alert">
          {error}
        </div>
      ) : null}
      <section className="workspaceCard">
        <div className="sellerListToolbar">
          <label className="sellerListSearch">
            <Icon name="search" />
            <input
              aria-label="جستجوی سفارش"
              placeholder="شماره سفارش یا نام مشتری"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <button
            type="button"
            className="secondary"
            aria-label="تازه‌سازی سفارش‌ها"
            onClick={() => setRefresh((v) => v + 1)}
          >
            <Icon name="refresh" />
          </button>
        </div>
        <div className="sellerListTabs">
          {[
            ["", "همه سفارش‌ها"],
            ["pending", "در انتظار"],
            ["processing", "در حال پردازش"],
            ["shipped", "ارسال‌شده"],
            ["completed", "تکمیل‌شده"],
            ["cancelled", "لغوشده"],
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={status === key ? "active" : ""}
              onClick={() => {
                setStatus(key);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="sellerOrderList" aria-busy={loading}>
          {rows.map((order) => (
            <article className="sellerOrderCard" key={order.id}>
              <header>
                <div>
                  <bdi>{order.number}</bdi>
                  <span
                    className={`workspaceBadge ${statusTone(order.status)}`}
                  >
                    {statusLabel(order.status)}
                  </span>
                </div>
                <time>{faDate(order.created_at)}</time>
              </header>
              <div className="sellerOrderFacts">
                <div>
                  <span>خریدار</span>
                  <b>{order.customer_name || "مشتری"}</b>
                </div>
                <div>
                  <span>تعداد کالا</span>
                  <b>{order.items_count.toLocaleString("fa-IR")} عدد</b>
                </div>
                <div>
                  <span>مبلغ فروش شما</span>
                  <b>{money(order.seller_total)}</b>
                </div>
                <div>
                  <span>پرداخت</span>
                  <b
                    className={`workspaceBadge ${statusTone(order.payment_status)}`}
                  >
                    {statusLabel(order.payment_status)}
                  </b>
                </div>
              </div>
              <footer>
                <button
                  type="button"
                  className="secondary"
                  aria-expanded={expanded === order.id}
                  onClick={() =>
                    setExpanded((current) =>
                      current === order.id ? null : order.id,
                    )
                  }
                >
                  {expanded === order.id ? "بستن جزئیات" : "جزئیات کالاها"}
                  <Icon name="chevron" />
                </button>
                <Link
                  href={`/seller/shipments?order=${order.id}`}
                  className="textButton"
                >
                  پیگیری ارسال
                </Link>
              </footer>
              {expanded === order.id ? (
                <div className="sellerOrderDetails">
                  <div className="workspaceTableWrap">
                    <table className="workspaceTable">
                      <thead>
                        <tr>
                          <th>کالا</th>
                          <th>تعداد</th>
                          <th>قیمت واحد</th>
                          <th>جمع</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items.map((item) => (
                          <tr key={item.id}>
                            <td>
                              {item.product_name}
                              <small>{item.variant_name}</small>
                            </td>
                            <td>{item.quantity.toLocaleString("fa-IR")}</td>
                            <td>{money(item.unit_price)}</td>
                            <td>{money(item.line_total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {order.shipping_address ? (
                    <p className="sellerOrderAddress">
                      <b>نشانی ارسال:</b>{" "}
                      {Object.values(order.shipping_address)
                        .filter((value) => typeof value === "string")
                        .join("، ")}
                    </p>
                  ) : null}
                  {order.tracking_code ? (
                    <p className="sellerOrderAddress">
                      کد رهگیری: <bdi>{order.tracking_code}</bdi>
                    </p>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
          {!rows.length ? (
            <p className="workspaceEmpty">
              {loading
                ? "در حال دریافت سفارش‌ها…"
                : "سفارشی در این وضعیت وجود ندارد."}
            </p>
          ) : null}
        </div>
        <div className="sellerListPagination">
          <span>
            {total.toLocaleString("fa-IR")} سفارش · صفحه{" "}
            {page.toLocaleString("fa-IR")} از {lastPage.toLocaleString("fa-IR")}
          </span>
          <button
            type="button"
            className="secondary"
            disabled={loading || page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            قبلی
          </button>
          <button
            type="button"
            className="secondary"
            disabled={loading || page >= lastPage}
            onClick={() => setPage((p) => p + 1)}
          >
            بعدی
          </button>
        </div>
      </section>
    </div>
  );
}
