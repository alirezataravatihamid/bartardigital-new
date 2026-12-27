"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dashboard, type DashboardData } from "@/lib/api";
import { Icon, type PanelIconName } from "@/components/Icon";
import { SalesChart } from "@/components/SalesChart";
import { faDate, money, statusLabel, statusTone } from "@/lib/status";

const trends = {
  sales: { label: "فروش پرداخت‌شده", unit: "تومان" },
  orders: { label: "تعداد سفارش", unit: "سفارش" },
  content: { label: "بازدید محتوا", unit: "بازدید" },
} as const;

type Trend = keyof typeof trends;

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0);
  const [trend, setTrend] = useState<Trend>("sales");
  useEffect(() => {
    let active = true;
    dashboard()
      .then((result) => {
        if (active) {
          setData(result);
          setError("");
        }
      })
      .catch((reason) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "دریافت اطلاعات انجام نشد.",
          );
      });
    return () => {
      active = false;
    };
  }, [refresh]);
  const tasks: Array<{
    label: string;
    hint: string;
    value: number;
    href: string;
    icon: PanelIconName;
    warning?: boolean;
  }> = data
    ? [
        {
          label: "سفارش‌های در جریان",
          hint: "پردازش و آماده‌سازی سفارش‌ها",
          value: data.pending_orders,
          href: "/orders",
          icon: "orders",
          warning: true,
        },
        {
          label: "هشدار موجودی",
          hint: "بررسی موجودی و تأمین کالا",
          value: data.low_stock,
          href: "/operations/warehouses",
          icon: "warehouse",
          warning: true,
        },
        {
          label: "تسویه فروشندگان",
          hint: "مشاهده درخواست‌ها و مانده‌ها",
          value: data.pending_settlements,
          href: "/sellers/settlements",
          icon: "settlement",
        },
      ]
    : [];
  const trendRows = trend === "content"
    ? (data?.content_chart ?? []).map(({ day, views }) => ({ day, value: Number(views) }))
    : (data?.sales_chart ?? []).map(({ day, total, orders_count }) => ({
        day,
        value: Number(trend === "sales" ? total : orders_count),
      }));

  return (
    <div className="page wide workspaceDashboard">
      <div className="workspaceWelcome">
        <div>
          <span className="workspaceEyebrow">مرکز مدیریت برتر دیجیتال</span>
          <h1>نمای امروز فروشگاه</h1>
          <p>فروش، موجودی و کارهایی که نیاز به رسیدگی دارند.</p>
        </div>
        <div className="workspaceActions">
          <button
            type="button"
            className="secondary"
            onClick={() => setRefresh((value) => value + 1)}
          >
            <Icon name="refresh" />
            تازه‌سازی
          </button>
          <Link href="/products/new" className="primary">
            <Icon name="plus" />
            افزودن محصول
          </Link>
        </div>
      </div>
      {error ? (
        <div className="bulkNotice error" role="alert">
          {error}
        </div>
      ) : null}
      {!data ? (
        <div className="workspaceMetrics" aria-label="در حال دریافت آمار">
          {[0, 1, 2, 3].map((n) => (
            <div className="workspaceSkeleton" key={n} />
          ))}
        </div>
      ) : (
        <>
          <nav className="dashboardWorkflows" aria-label="میانبرهای مدیریت">
            <Link href="/products/bulk-editor"><Icon name="catalog" /> ویرایش گروهی</Link>
            <Link href="/content/posts/new"><Icon name="posts" /> نوشته جدید</Link>
            <Link href="/settings/warranties"><Icon name="warranty" /> گارانتی‌ها</Link>
            <Link href="/settings/shipping"><Icon name="shipping" /> حمل‌ونقل</Link>
          </nav>
          <div className="workspaceMetrics">
            <Link href="/reports" className="workspaceMetric accent">
              <header>
                <span>فروش امروز</span>
                <Icon name="reports" />
              </header>
              <strong>
                {Number(data.sales_today).toLocaleString("fa-IR")}
                <small>تومان</small>
              </strong>
              <small>
                {Number(data.orders_today).toLocaleString("fa-IR")} سفارش امروز
              </small>
            </Link>
            <Link href="/reports" className="workspaceMetric">
              <header>
                <span>فروش ماه</span>
                <Icon name="accounting" />
              </header>
              <strong>
                {Number(data.sales_month).toLocaleString("fa-IR")}
                <small>تومان</small>
              </strong>
              <small>پرداخت‌های موفق این ماه</small>
            </Link>
            <Link href="/accounting" className="workspaceMetric">
              <header>
                <span>حاشیه سود ثبت‌شده</span>
                <Icon name="pricing" />
              </header>
              <strong>
                {Number(data.gross_margin_month).toLocaleString("fa-IR")}
                <small>تومان</small>
              </strong>
              <small>بر اساس بهای خرید ثبت‌شده</small>
            </Link>
            <Link href="/operations/warehouses" className="workspaceMetric">
              <header>
                <span>کالای نیازمند تأمین</span>
                <Icon name="warehouse" />
              </header>
              <strong>
                {Number(data.low_stock).toLocaleString("fa-IR")}
                <small>مورد</small>
              </strong>
              <small>موجودی کمتر از حد هشدار</small>
            </Link>
          </div>
          <div className="workspaceColumns">
            <div className="workspaceCardStack">
              <section className="workspaceCard">
                <header>
                  <h2>روند فروش، سفارش و بازدید</h2>
                  <Link href="/reports">گزارش کامل</Link>
                </header>
                <div className="dashboardTrendFilters" aria-label="شاخص نمودار">
                  {(Object.keys(trends) as Trend[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      className="secondary"
                      aria-pressed={trend === key}
                      onClick={() => setTrend(key)}
                    >
                      {trends[key].label}
                    </button>
                  ))}
                </div>
                <SalesChart rows={trendRows} {...trends[trend]} />
              </section>
              <section className="workspaceCard">
                <header>
                  <h2>سفارش‌های اخیر</h2>
                  <Link href="/orders">همه سفارش‌ها</Link>
                </header>
                <div className="workspaceTableWrap">
                  <table className="workspaceTable">
                    <thead>
                      <tr>
                        <th>سفارش / مشتری</th>
                        <th>مبلغ</th>
                        <th>وضعیت</th>
                        <th>تاریخ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent_orders.slice(0, 6).map((order) => (
                        <tr key={order.id}>
                          <td>
                            <Link
                              href={`/orders?q=${encodeURIComponent(order.number)}`}
                            >
                              {order.number}
                            </Link>
                            <small>
                              {order.customer_name || order.mobile || "مشتری"}
                            </small>
                          </td>
                          <td>{money(order.grand_total)}</td>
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
                    <p className="workspaceEmpty">سفارشی ثبت نشده است.</p>
                  ) : null}
                </div>
              </section>
            </div>
            <div className="workspaceCardStack">
              <section className="workspaceCard">
                <header>
                  <h2>اولویت‌های رسیدگی</h2>
                  <Icon name="bell" />
                </header>
                {tasks.map((task) => (
                  <Link
                    className="workspaceTask"
                    href={task.href}
                    key={task.href}
                  >
                    <i className={task.warning ? "warning" : ""}>
                      <Icon name={task.icon} />
                    </i>
                    <div>
                      <b>{task.label}</b>
                      <small>{task.hint}</small>
                    </div>
                    <strong>
                      {task.icon === "settlement"
                        ? money(task.value)
                        : Number(task.value).toLocaleString("fa-IR")}
                    </strong>
                  </Link>
                ))}
              </section>
              <section className="workspaceCard">
                <header>
                  <h2>پرفروش‌های ماه</h2>
                  <Link href="/products">محصولات</Link>
                </header>
                {data.top_products_month.slice(0, 5).map((product, index) => (
                  <div className="workspaceTask" key={product.product_name}>
                    <i>{(index + 1).toLocaleString("fa-IR")}</i>
                    <div>
                      <b>{product.product_name}</b>
                      <small>
                        {Number(product.units).toLocaleString("fa-IR")} عدد ·{" "}
                        {money(Number(product.revenue))}
                      </small>
                    </div>
                  </div>
                ))}
                {!data.top_products_month.length ? (
                  <p className="workspaceEmpty">
                    فروشی در این ماه ثبت نشده است.
                  </p>
                ) : null}
              </section>
              <section className="workspaceCard">
                <header>
                  <h2>محتوا و مجله</h2>
                  <Link href="/content/posts">مدیریت نوشته‌ها</Link>
                </header>
                <div className="workspaceCardBody">
                  <div className="dashboardContentStats">
                    <div>
                      <strong>
                        {data.content_views_month.toLocaleString("fa-IR")}
                      </strong>
                      <span>بازدید ماه</span>
                    </div>
                    <div>
                      <strong>
                        {data.content_likes_month.toLocaleString("fa-IR")}
                      </strong>
                      <span>پسند کاربران</span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
          <nav className="workspaceShortcuts" aria-label="کارهای پرکاربرد">
            <Link href="/products/bulk-editor">
              <Icon name="bulk" />
              ویرایش گروهی محصولات
            </Link>
            <Link href="/settings/auto-pricing">
              <Icon name="pricing" />
              قیمت‌گذاری دالگا
            </Link>
            <Link href="/content/posts/new">
              <Icon name="posts" />
              نوشته جدید
            </Link>
            <Link href="/settings/system-health">
              <Icon name="health" />
              سلامت سرویس‌ها
            </Link>
          </nav>
        </>
      )}
    </div>
  );
}
