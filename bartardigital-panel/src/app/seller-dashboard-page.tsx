"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { sellerDashboard, type SellerDashboardData } from "@/lib/api";
import { Icon } from "@/components/Icon";
import { SalesChart } from "@/components/SalesChart";
import { faDate, money, statusLabel, statusTone } from "@/lib/status";

export default function SellerDashboardPage() {
  const [data, setData] = useState<SellerDashboardData | null>(null),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    sellerDashboard()
      .then((value) => {
        if (active) {
          setData(value);
          setError("");
        }
      })
      .catch((reason) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "دریافت اطلاعات فروشگاه انجام نشد.",
          );
      });
    return () => {
      active = false;
    };
  }, [refresh]);
  const hasRating = Number(data?.seller.rating_count) > 0;
  return (
    <div className="page wide sellerWorkspace">
      <div className="workspaceWelcome">
        <div className="sellerWelcomeIdentity">
          {data?.seller.logo_path ? (
            <img src={data.seller.logo_path} alt="" width={54} height={54} />
          ) : (
            <span className="sellerWorkspaceAvatar">
              <Icon name="sellers" />
            </span>
          )}
          <div>
            <span className="workspaceEyebrow">مرکز فروشندگان</span>
            <h1>{data?.seller.name ?? "فروشگاه من"}</h1>
            <p>کارهای امروز، عملکرد فروش و وضعیت تسویه.</p>
          </div>
        </div>
        <div className="workspaceActions">
          <button
            type="button"
            className="secondary"
            aria-label="تازه‌سازی آمار"
            onClick={() => setRefresh((value) => value + 1)}
          >
            <Icon name="refresh" />
          </button>
          <Link className="primary" href="/seller/products?tab=catalog">
            <Icon name="plus" />
            افزودن کالا
          </Link>
        </div>
      </div>
      {error ? (
        <div className="bulkNotice error" role="alert">
          {error}
        </div>
      ) : null}
      {!data ? (
        <div className="workspaceMetrics" aria-label="دریافت اطلاعات فروشنده">
          {[0, 1, 2, 3].map((n) => (
            <div className="workspaceSkeleton" key={n} />
          ))}
        </div>
      ) : (
        <>
          <div className="workspaceMetrics">
            <Link className="workspaceMetric accent" href="/seller/finance">
              <header>
                <span>فروش امروز</span>
                <Icon name="reports" />
              </header>
              <strong>
                {Number(data.sales_today).toLocaleString("fa-IR")}
                <small>تومان</small>
              </strong>
              <small>فروش پرداخت‌شده امروز</small>
            </Link>
            <Link className="workspaceMetric" href="/seller/orders">
              <header>
                <span>سفارش در انتظار</span>
                <Icon name="orders" />
              </header>
              <strong>
                {data.pending_orders.toLocaleString("fa-IR")}
                <small>سفارش</small>
              </strong>
              <small>نیازمند پردازش فروشگاه</small>
            </Link>
            <Link className="workspaceMetric" href="/seller/offers">
              <header>
                <span>کالاهای فعال</span>
                <Icon name="products" />
              </header>
              <strong>
                {data.active_offers.toLocaleString("fa-IR")}
                <small>پیشنهاد</small>
              </strong>
              <small>
                از {data.offers_count.toLocaleString("fa-IR")} پیشنهاد فروش
              </small>
            </Link>
            <Link className="workspaceMetric" href="/seller/finance">
              <header>
                <span>تسویه در انتظار</span>
                <Icon name="accounting" />
              </header>
              <strong>
                {Number(data.pending_settlement_amount ?? 0).toLocaleString(
                  "fa-IR",
                )}
                <small>تومان</small>
              </strong>
              <small>
                {Number(data.pending_settlements ?? 0).toLocaleString("fa-IR")}{" "}
                درخواست تسویه
              </small>
            </Link>
          </div>
          <div className="workspaceColumns">
            <div className="workspaceCardStack">
              <section className="workspaceCard">
                <header>
                  <h2>روند فروش فروشگاه</h2>
                  <span className="workspaceBadge">۳۰ روز اخیر</span>
                </header>
                <SalesChart
                  rows={(data.sales_chart ?? []).map((row) => ({
                    day: row.day,
                    value: Number(row.sales),
                  }))}
                />
              </section>
              <section className="workspaceCard">
                <header>
                  <h2>آخرین سفارش‌ها</h2>
                  <Link href="/seller/orders">همه سفارش‌ها</Link>
                </header>
                <div className="workspaceTableWrap">
                  <table className="workspaceTable">
                    <thead>
                      <tr>
                        <th>سفارش</th>
                        <th>مبلغ فروش شما</th>
                        <th>وضعیت</th>
                        <th>تاریخ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent_orders.slice(0, 6).map((order) => (
                        <tr key={order.id}>
                          <td>
                            <Link
                              href={`/seller/orders?q=${encodeURIComponent(order.number)}`}
                            >
                              {order.number}
                            </Link>
                            <small>
                              {order.items_count.toLocaleString("fa-IR")} کالا
                            </small>
                          </td>
                          <td>{money(order.seller_total)}</td>
                          <td>
                            <span
                              className={`workspaceBadge ${statusTone(order.status)}`}
                            >
                              {statusLabel(order.status)}
                            </span>
                          </td>
                          <td>{faDate(order.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!data.recent_orders.length ? (
                    <p className="workspaceEmpty">
                      هنوز سفارشی دریافت نکرده‌اید.
                    </p>
                  ) : null}
                </div>
              </section>
            </div>
            <div className="workspaceCardStack">
              <section className="workspaceCard">
                <header>
                  <h2>کارهای امروز</h2>
                  <Icon name="bell" />
                </header>
                <Link
                  className="workspaceTask"
                  href="/seller/orders?status=processing"
                >
                  <i>
                    <Icon name="orders" />
                  </i>
                  <div>
                    <b>پردازش سفارش‌ها</b>
                    <small>آماده‌سازی و تحویل به ارسال</small>
                  </div>
                  <strong>{data.pending_orders.toLocaleString("fa-IR")}</strong>
                </Link>
                <Link className="workspaceTask" href="/seller/inventory">
                  <i className="warning">
                    <Icon name="warehouse" />
                  </i>
                  <div>
                    <b>تأمین موجودی</b>
                    <small>کالاهای نزدیک به اتمام</small>
                  </div>
                  <strong>
                    {data.low_stock_count.toLocaleString("fa-IR")}
                  </strong>
                </Link>
                <Link className="workspaceTask" href="/seller/returns">
                  <i className="warning">
                    <Icon name="refresh" />
                  </i>
                  <div>
                    <b>بررسی مرجوعی‌ها</b>
                    <small>درخواست‌های باز مشتریان</small>
                  </div>
                  <strong>
                    {Number(data.open_returns ?? 0).toLocaleString("fa-IR")}
                  </strong>
                </Link>
              </section>
              <section className="workspaceCard">
                <header>
                  <h2>خلاصه مالی ماه</h2>
                  <Link href="/seller/finance">جزئیات</Link>
                </header>
                <div className="sellerMoneySummary">
                  <div>
                    <span>فروش ناخالص</span>
                    <b>{money(data.sales_month ?? 0)}</b>
                  </div>
                  <div>
                    <span>کمیسیون برآوردی</span>
                    <b>{money(data.commission_month ?? 0)}</b>
                  </div>
                  <div className="net">
                    <span>خالص پس از کمیسیون</span>
                    <b>{money(data.net_sales_month ?? 0)}</b>
                  </div>
                </div>
              </section>
              <section className="workspaceCard">
                <header>
                  <h2>عملکرد فروشگاه</h2>
                  <span className="workspaceBadge success">
                    {data.seller.performance_badge || "در حال ارزیابی"}
                  </span>
                </header>
                <div className="sellerQuality">
                  <div>
                    <span>رضایت خریداران</span>
                    <strong>
                      {hasRating
                        ? `${Number(data.seller.satisfaction_rate ?? 0).toLocaleString("fa-IR")}٪`
                        : "هنوز امتیازی ثبت نشده"}
                    </strong>
                  </div>
                  <div>
                    <span>ارسال به‌موقع</span>
                    <strong>
                      {Number(data.seller.successful_orders) > 0
                        ? `${Number(data.seller.on_time_delivery_rate ?? 0).toLocaleString("fa-IR")}٪`
                        : "در حال ارزیابی"}
                    </strong>
                  </div>
                  <div>
                    <span>امتیاز فروشگاه</span>
                    <strong>
                      {hasRating
                        ? `${Number(data.seller.rating_average).toLocaleString("fa-IR")} از ۵`
                        : "—"}
                    </strong>
                  </div>
                </div>
              </section>
            </div>
          </div>
          <nav className="workspaceShortcuts" aria-label="دسترسی سریع فروشنده">
            <Link href="/seller/offers">
              <Icon name="pricing" />
              قیمت و موجودی
            </Link>
            <Link href="/seller/products?tab=request">
              <Icon name="plus" />
              ثبت کالای جدید
            </Link>
            <Link href="/seller/shipments">
              <Icon name="shipping" />
              مدیریت ارسال‌ها
            </Link>
            <Link href="/seller/finance">
              <Icon name="settlement" />
              گزارش تسویه‌ها
            </Link>
          </nav>
        </>
      )}
    </div>
  );
}
