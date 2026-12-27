"use client";

import { useRemoteData } from "@/lib/useRemoteData";

import { useMemo, useState, useCallback } from "react";
import { businessReport, type BusinessReport } from "@/lib/api";

const toman = (value: number) =>
  `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;
const number = (value: number) => new Intl.NumberFormat("fa-IR").format(value);
const orderStatus: Record<string, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  paid: "پرداخت‌شده",
  shipped: "ارسال‌شده",
  completed: "تکمیل‌شده",
  cancelled: "لغوشده",
  refunded: "مرجوع/بازپرداخت",
};
const settlementStatus: Record<string, string> = {
  pending: "در انتظار",
  approved: "بررسی‌شده",
  paid: "پرداخت‌شده",
  cancelled: "لغوشده",
};

const emptyRemoteData: BusinessReport | null = null;

export default function ReportsPage() {
  const [days, setDays] = useState(30);

  const { data, error: requestError } = useRemoteData<BusinessReport | null>(
    useCallback(() => businessReport(days), [days]),
    emptyRemoteData,
    "خطا در دریافت گزارش",
    0,
  );
  const error = requestError;

  const max = useMemo(
    () => Math.max(1, ...(data?.daily.map((x) => Number(x.sales)) || [1])),
    [data],
  );

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["شاخص", "مقدار"],
      ["فروش دوره", data.sales],
      ["سفارش موفق", data.orders],
      ["نرخ موفقیت پرداخت", `${data.payment_success_rate}%`],
      ["میانگین سفارش", data.average_order_value],
      ["مشتری یکتا", data.unique_customers],
      ["تعداد کالای فروخته شده", data.units_sold],
      ["تخفیف", data.discounts],
      ["درآمد ارسال", data.shipping_income],
      ["مصرف کیف پول", data.wallet_usage],
      ["درآمد گارانتی", data.warranty_revenue],
      ["مبلغ لغو", data.cancelled_amount],
      ["مبلغ بازپرداخت", data.refunded_amount],
      ["حاشیه ناخالص تخمینی", data.estimated_gross_margin],
      ["پوشش قیمت خرید", `${data.cost_coverage_percent}%`],
      ["ارزش فروش موجودی", data.inventory_value],
      ["ارزش خرید موجودی", data.inventory_cost_value],
      ["تسویه در انتظار", data.pending_settlement_amount],
      ["تسویه پرداخت شده دوره", data.paid_settlement_amount],
      [],
      ["کالا", "SKU", "تعداد", "درآمد"],
      ...data.top_products.map((x) => [
        x.product_name,
        x.sku || "",
        x.units,
        x.revenue,
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `bartardigital-report-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page wide reportsPage">
      <div className="pageHead">
        <div>
          <small>گزارش‌های مدیریتی</small>
          <h1>گزارش‌های مالی و مدیریتی</h1>
          <p>
            فروش، حاشیه، پرداخت، موجودی، تسویه فروشندگان و مرجوعی در یک داشبورد
            حسابداری.
          </p>
        </div>
        <div className="pageActions">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={7}>۷ روز</option>
            <option value={30}>۳۰ روز</option>
            <option value={90}>۹۰ روز</option>
            <option value={365}>یک سال</option>
          </select>
          <button
            type="button"
            className="secondary"
            onClick={exportCsv}
            disabled={!data}
          >
            خروجی CSV
          </button>
        </div>
      </div>
      {error ? <div className="panel errorBox">{error}</div> : null}
      {data ? (
        <>
          <section className="reportKpis">
            <article>
              <small>فروش دوره</small>
              <strong>{toman(data.sales)}</strong>
              <em>
                {data.sales_growth_percent == null
                  ? "بدون دوره مقایسه"
                  : `${data.sales_growth_percent > 0 ? "+" : ""}${data.sales_growth_percent}% نسبت به دوره قبل`}
              </em>
            </article>
            <article>
              <small>سفارش موفق</small>
              <strong>{number(data.orders)}</strong>
              <em>{data.payment_success_rate}% نرخ موفقیت پرداخت</em>
            </article>
            <article>
              <small>میانگین سفارش</small>
              <strong>{toman(data.average_order_value)}</strong>
              <em>{number(data.unique_customers)} مشتری یکتا</em>
            </article>
            <article>
              <small>حاشیه ناخالص تخمینی</small>
              <strong>{toman(data.estimated_gross_margin)}</strong>
              <em>{data.cost_coverage_percent}% پوشش قیمت خرید سفارش‌ها</em>
            </article>
            <article>
              <small>ارزش فروش موجودی</small>
              <strong>{toman(data.inventory_value)}</strong>
              <em>بهای خرید تقریبی: {toman(data.inventory_cost_value)}</em>
            </article>
            <article>
              <small>تخفیف</small>
              <strong>{toman(data.discounts)}</strong>
              <em>کیف پول: {toman(data.wallet_usage)}</em>
            </article>
            <article>
              <small>ارسال + گارانتی</small>
              <strong>
                {toman(data.shipping_income + data.warranty_revenue)}
              </strong>
              <em>{number(data.units_sold)} قلم فروخته‌شده</em>
            </article>
            <article>
              <small>لغو + بازپرداخت</small>
              <strong>
                {toman(data.cancelled_amount + data.refunded_amount)}
              </strong>
              <em>{number(data.return_requests)} درخواست مرجوعی</em>
            </article>
            <article>
              <small>تسویه در انتظار</small>
              <strong>{toman(data.pending_settlement_amount)}</strong>
              <em>پرداخت این دوره: {toman(data.paid_settlement_amount)}</em>
            </article>
            <article>
              <small>هشدار موجودی</small>
              <strong>{number(data.low_stock)}</strong>
              <em>
                {number(data.out_of_stock_offers)} Offer ناموجود ·{" "}
                {number(data.auto_pricing_products)} قیمت‌گذاری خودکار
              </em>
            </article>
          </section>

          <section className="panel salesChart">
            <div className="sectionTitleRow">
              <div>
                <small>روند فروش</small>
                <h2>روند فروش روزانه</h2>
              </div>
              <span>{number(data.all_orders)} سفارش ثبت‌شده</span>
            </div>
            <div className="barChart">
              {data.daily.map((x) => (
                <div
                  className="barItem"
                  key={x.day}
                  title={`${x.day} - ${toman(Number(x.sales))}`}
                >
                  <i
                    style={{
                      height: `${Math.max(4, (Number(x.sales) / max) * 100)}%`,
                    }}
                  />
                  <span>
                    {new Date(x.day).toLocaleDateString("fa-IR", {
                      month: "numeric",
                      day: "numeric",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="reportColumns">
            <section className="panel">
              <h3>پرفروش‌ترین کالاها</h3>
              <div className="reportList">
                {data.top_products.map((x, i) => (
                  <div className="reportRow" key={`${x.product_name}-${i}`}>
                    <span>
                      <b>
                        {number(i + 1)}. {x.product_name}
                      </b>
                      <small>
                        {x.sku || "—"} · {number(Number(x.units))} عدد
                      </small>
                    </span>
                    <strong>{toman(Number(x.revenue))}</strong>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel">
              <h3>عملکرد فروشندگان</h3>
              <div className="reportList">
                {data.top_sellers.map((x, i) => (
                  <div className="reportRow" key={x.seller_id}>
                    <span>
                      <b>
                        {number(i + 1)}. {x.seller_name}
                      </b>
                      <small>{number(x.units)} قلم فروخته‌شده</small>
                    </span>
                    <strong>{toman(x.revenue)}</strong>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="reportColumns">
            <section className="panel">
              <h3>وضعیت سفارش‌ها</h3>
              <div className="paymentReport">
                {data.order_statuses.map((x) => (
                  <div key={x.status}>
                    <b>{orderStatus[x.status] || x.status}</b>
                    <strong>{toman(Number(x.amount))}</strong>
                    <small>{number(Number(x.count))} سفارش</small>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel">
              <h3>وضعیت تسویه فروشندگان</h3>
              <div className="paymentReport">
                {data.settlement_statuses.map((x) => (
                  <div key={x.status}>
                    <b>{settlementStatus[x.status] || x.status}</b>
                    <strong>{toman(Number(x.amount))}</strong>
                    <small>{number(Number(x.count))} تسویه</small>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="panel">
            <h3>روش‌های پرداخت</h3>
            <div className="paymentReport">
              {data.payment_methods.map((x) => (
                <div key={x.method}>
                  <b>{x.method || "نامشخص"}</b>
                  <strong>{toman(Number(x.amount))}</strong>
                  <small>{number(Number(x.count))} تراکنش</small>
                </div>
              ))}
            </div>
          </section>
          <p className="reportFootnote">
            حاشیه ناخالص فقط برای Order Itemهایی محاسبه می‌شود که قیمت خرید در
            لحظه سفارش ذخیره شده باشد؛ درصد پوشش کنار شاخص نمایش داده شده است.
          </p>
        </>
      ) : (
        <div className="panel emptyState">
          <span className="spinner" /> در حال محاسبه گزارش…
        </div>
      )}
    </div>
  );
}
