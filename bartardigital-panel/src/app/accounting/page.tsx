"use client";
import { useRemoteData } from "@/lib/useRemoteData";

import { useEffect, useMemo, useState, useCallback } from "react";
import {
  accountingAccounts,
  accountingJournals,
  accountingSummary,
  businessReport,
  createAccountingJournal,
  syncAccounting,
  type AccountingAccountRow,
  type AccountingJournalEntryRow,
  type AccountingSummary,
  type BusinessReport,
} from "@/lib/api";
import { Icon } from "@/components/Icon";

const nf = new Intl.NumberFormat("fa-IR");
const toman = (v: number) => `${nf.format(v)} تومان`;
const pct = (v: number) => `${nf.format(Math.round(v * 10) / 10)}٪`;
const labels: Record<string, string> = {
  paid: "پرداخت‌شده",
  pending: "در انتظار",
  approved: "بررسی‌شده",
  cancelled: "لغوشده",
  refunded: "مرجوع",
  processing: "در پردازش",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  wallet: "کیف پول",
  online: "درگاه آنلاین",
  cod: "پرداخت در محل",
  asset: "دارایی",
  liability: "بدهی",
  equity: "حقوق مالکانه",
  revenue: "درآمد",
  expense: "هزینه",
};

function FinancialBars({ rows }: { rows: BusinessReport["daily"] }) {
  const max = Math.max(1, ...rows.map((r) => r.sales));
  return (
    <div className="accountingBars accountingBarsLarge">
      {rows.map((r) => (
        <div className="accountingBar" key={r.day}>
          <i style={{ height: `${Math.max(3, (r.sales / max) * 100)}%` }} />
          <small>
            {new Date(r.day).toLocaleDateString("fa-IR", {
              day: "2-digit",
              month: "2-digit",
            })}
          </small>
        </div>
      ))}
    </div>
  );
}

function LedgerWorkbench() {
  const [accounts, setAccounts] = useState<AccountingAccountRow[]>([]);
  const [summary, setSummary] = useState<AccountingSummary | null>(null);
  const [journals, setJournals] = useState<AccountingJournalEntryRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showEntry, setShowEntry] = useState(false);
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [entryDate, setEntryDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [lines, setLines] = useState<
    Array<{
      account_id: string;
      debit: string;
      credit: string;
      description: string;
    }>
  >([
    { account_id: "", debit: "", credit: "", description: "" },
    { account_id: "", debit: "", credit: "", description: "" },
  ]);
  const load = () =>
    Promise.all([
      accountingAccounts(),
      accountingSummary(),
      accountingJournals({ page: 1 }),
    ]).then(([a, s, j]) => {
      setAccounts(a);
      setSummary(s);
      setJournals(j.data);
    });
  useEffect(() => {
    load().catch(() => setMessage("دریافت دفتر حسابداری انجام نشد."));
  }, []);
  const debit = lines.reduce((n, l) => n + (Number(l.debit) || 0), 0),
    credit = lines.reduce((n, l) => n + (Number(l.credit) || 0), 0);
  const sync = async () => {
    setBusy(true);
    setMessage("");
    try {
      const r = await syncAccounting(1500);
      await load();
      setMessage(
        `${nf.format(r.created)} سند فروش جدید ثبت شد؛ ${nf.format(r.skipped)} مورد قبلا ثبت شده بود.`,
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "همگام‌سازی ناموفق بود");
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (
      !description.trim() ||
      debit <= 0 ||
      debit !== credit ||
      lines.some((l) => !l.account_id)
    ) {
      setMessage("شرح، حساب‌ها و تراز برابر بدهکار/بستانکار را تکمیل کنید.");
      return;
    }
    setBusy(true);
    try {
      await createAccountingJournal({
        entry_date: entryDate,
        description: description.trim(),
        reference: reference.trim() || undefined,
        lines: lines.map((l) => ({
          account_id: l.account_id,
          description: l.description || undefined,
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
        })),
      });
      setShowEntry(false);
      setDescription("");
      setReference("");
      setLines([
        { account_id: "", debit: "", credit: "", description: "" },
        { account_id: "", debit: "", credit: "", description: "" },
      ]);
      await load();
      setMessage("سند دستی با موفقیت ثبت شد.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "ثبت سند ناموفق بود");
    } finally {
      setBusy(false);
    }
  };
  const updateLine = (
    i: number,
    key: "account_id" | "debit" | "credit" | "description",
    value: string,
  ) =>
    setLines((v) =>
      v.map((x, n) =>
        n === i
          ? {
              ...x,
              [key]: value,
              ...(key === "debit" && value ? { credit: "" } : {}),
              ...(key === "credit" && value ? { debit: "" } : {}),
            }
          : x,
      ),
    );
  return (
    <section className="ledgerWorkbench">
      <div className="ledgerHead">
        <div>
          <small className="eyebrow">دفتر حسابداری دوبل</small>
          <h2>دفتر حسابداری و کنترل تراز</h2>
          <p>
            سند دوبل، سرفصل حساب، تراز آزمایشی و سود و زیان؛ فروش‌های پرداخت‌شده
            به‌صورت بدون ثبت تکراری همگام می‌شوند.
          </p>
        </div>
        <div className="toolbar">
          <button
            type="button"
            className="btn ghost"
            disabled={busy}
            onClick={sync}
          >
            {busy ? "در حال همگام‌سازی…" : "همگام‌سازی فروش"}
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => setShowEntry((v) => !v)}
          >
            + سند دستی
          </button>
        </div>
      </div>
      {message && <div className="ledgerNotice">{message}</div>}
      {summary && (
        <>
          <div className="ledgerKpis">
            <article>
              <small>جمع بدهکار</small>
              <strong>{toman(summary.total_debit)}</strong>
            </article>
            <article>
              <small>جمع بستانکار</small>
              <strong>{toman(summary.total_credit)}</strong>
            </article>
            <article>
              <small>سود/زیان دفتر</small>
              <strong>{toman(summary.profit_loss.net_profit)}</strong>
            </article>
            <article className={summary.is_balanced ? "ok" : "danger"}>
              <small>کنترل تراز</small>
              <strong>{summary.is_balanced ? "تراز است" : "عدم توازن"}</strong>
              <span>{nf.format(summary.entries_count)} سند ثبت‌شده</span>
            </article>
          </div>
          <div className="accountingMainGrid">
            <section className="panel">
              <h3>صورت سود و زیان دفتر</h3>
              <div className="ledgerStatement">
                <span>
                  درآمدها <b>{toman(summary.profit_loss.revenue)}</b>
                </span>
                <span>
                  هزینه‌ها <b>{toman(summary.profit_loss.expense)}</b>
                </span>
                <span className="profitLine">
                  نتیجه دوره <b>{toman(summary.profit_loss.net_profit)}</b>
                </span>
              </div>
            </section>
            <section className="panel">
              <h3>نمای ترازنامه</h3>
              <div className="ledgerStatement">
                <span>
                  دارایی‌ها <b>{toman(summary.balance_sheet.assets)}</b>
                </span>
                <span>
                  بدهی‌ها <b>{toman(summary.balance_sheet.liabilities)}</b>
                </span>
                <span>
                  حقوق مالکانه <b>{toman(summary.balance_sheet.equity)}</b>
                </span>
                <span className="profitLine">
                  نتیجه جاری{" "}
                  <b>{toman(summary.balance_sheet.current_result)}</b>
                </span>
              </div>
            </section>
          </div>
          <section className="panel trialPanel">
            <div className="sectionTitleRow">
              <div>
                <small className="eyebrow">تراز آزمایشی</small>
                <h3>تراز آزمایشی سرفصل‌ها</h3>
              </div>
            </div>
            <div className="tableScroll">
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>کد</th>
                    <th>حساب</th>
                    <th>ماهیت</th>
                    <th>بدهکار</th>
                    <th>بستانکار</th>
                    <th>مانده</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.trial_balance.map((r) => (
                    <tr key={r.id}>
                      <td dir="ltr">{r.code}</td>
                      <td>
                        <b>{r.name}</b>
                      </td>
                      <td>{labels[r.type] || r.type}</td>
                      <td>{toman(r.debit)}</td>
                      <td>{toman(r.credit)}</td>
                      <td>
                        <b>{toman(r.balance)}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      {showEntry && (
        <section className="panel journalComposer">
          <div className="sectionTitleRow">
            <h3>ثبت سند دستی</h3>
            <b
              className={
                debit === credit && debit > 0 ? "balanceOk" : "balanceBad"
              }
            >
              بدهکار {toman(debit)} / بستانکار {toman(credit)}
            </b>
          </div>
          <div className="journalMeta">
            <label>
              تاریخ
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </label>
            <label>
              شرح سند
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="شرح سند"
              />
            </label>
            <label>
              مرجع
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="اختیاری"
              />
            </label>
          </div>
          <div className="journalLines">
            {lines.map((l, i) => (
              <div className="journalLine" key={i}>
                <select
                  value={l.account_id}
                  onChange={(e) => updateLine(i, "account_id", e.target.value)}
                >
                  <option value="">انتخاب حساب…</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </option>
                  ))}
                </select>
                <input
                  inputMode="numeric"
                  placeholder="بدهکار"
                  value={l.debit}
                  onChange={(e) =>
                    updateLine(i, "debit", e.target.value.replace(/\D/g, ""))
                  }
                />
                <input
                  inputMode="numeric"
                  placeholder="بستانکار"
                  value={l.credit}
                  onChange={(e) =>
                    updateLine(i, "credit", e.target.value.replace(/\D/g, ""))
                  }
                />
                <input
                  placeholder="شرح ردیف"
                  value={l.description}
                  onChange={(e) => updateLine(i, "description", e.target.value)}
                />
                {lines.length > 2 && (
                  <button
                    type="button"
                    className="iconButton"
                    aria-label="حذف ردیف"
                    onClick={() => setLines((v) => v.filter((_, n) => n !== i))}
                  >
                    <Icon name="trash" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="toolbar">
            <button
              type="button"
              className="btn ghost"
              onClick={() =>
                setLines((v) => [
                  ...v,
                  { account_id: "", debit: "", credit: "", description: "" },
                ])
              }
            >
              <Icon name="plus" /> ردیف
            </button>
            <button
              type="button"
              className="btn primary"
              disabled={busy || debit !== credit || debit <= 0}
              onClick={save}
            >
              ثبت و قطعی‌کردن سند
            </button>
          </div>
        </section>
      )}
      <section className="panel">
        <div className="sectionTitleRow">
          <div>
            <small className="eyebrow">دفتر روزنامه</small>
            <h3>آخرین اسناد دفتر روزنامه</h3>
          </div>
        </div>
        <div className="journalCards">
          {journals.slice(0, 12).map((j) => (
            <article key={j.id}>
              <div>
                <b>{j.entry_no}</b>
                <small>
                  {new Date(j.entry_date).toLocaleDateString("fa-IR")} ·{" "}
                  {j.source_type === "order_payment"
                    ? "خودکار از سفارش"
                    : "سند دستی"}
                </small>
              </div>
              <p>{j.description}</p>
              <strong>
                {toman(j.lines.reduce((n, l) => n + Number(l.debit || 0), 0))}
              </strong>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

export default function AccountingPage() {
  const [days, setDays] = useState(30);
  const { data, error } = useRemoteData<BusinessReport | null>(
    useCallback(() => businessReport(days), [days]),
    null,
    "خطا در گزارش مالی",
  );
  const marginRate = useMemo(
    () =>
      data && data.tracked_product_revenue > 0
        ? (data.estimated_gross_margin / data.tracked_product_revenue) * 100
        : 0,
    [data],
  );
  if (error)
    return (
      <div className="page">
        <div className="panel errorBox">{error}</div>
      </div>
    );
  return (
    <div className="page wide accountingCenter">
      <div className="pageHead">
        <div>
          <small>مرکز مالی</small>
          <h1>مرکز حسابداری و مالی</h1>
          <p>
            حسابداری مدیریتی + دفتر دوبل: فروش، بهای تمام‌شده، سود، انبار،
            تسویه، پرداخت و سند حسابداری.
          </p>
        </div>
        <div className="segmented">
          <button
            type="button"
            className={days === 30 ? "active" : ""}
            onClick={() => setDays(30)}
          >
            ۳۰ روز
          </button>
          <button
            type="button"
            className={days === 90 ? "active" : ""}
            onClick={() => setDays(90)}
          >
            ۹۰ روز
          </button>
          <button
            type="button"
            className={days === 365 ? "active" : ""}
            onClick={() => setDays(365)}
          >
            یک سال
          </button>
        </div>
      </div>
      {!data ? (
        <div className="panel emptyState">
          <span className="spinner" /> در حال محاسبه شاخص‌های مالی…
        </div>
      ) : (
        <>
          <section className="accountingKpis">
            <article>
              <small>فروش خالص دوره</small>
              <strong>{toman(data.sales)}</strong>
              <span>
                {data.sales_growth_percent == null
                  ? "بدون دوره مقایسه"
                  : `${pct(data.sales_growth_percent)} رشد`}
              </span>
            </article>
            <article>
              <small>حاشیه سود تخمینی</small>
              <strong>{toman(data.estimated_gross_margin)}</strong>
              <span>{pct(marginRate)} روی اقلام دارای بهای خرید</span>
            </article>
            <article>
              <small>ارزش فروش انبار</small>
              <strong>{toman(data.inventory_value)}</strong>
              <span>بهای خرید {toman(data.inventory_cost_value)}</span>
            </article>
            <article>
              <small>مطالبات فروشندگان</small>
              <strong>{toman(data.pending_settlement_amount)}</strong>
              <span>تسویه‌شده {toman(data.paid_settlement_amount)}</span>
            </article>
            <article>
              <small>میانگین ارزش سفارش</small>
              <strong>{toman(data.average_order_value)}</strong>
              <span>{nf.format(data.orders)} سفارش موفق</span>
            </article>
            <article>
              <small>نرخ موفقیت پرداخت</small>
              <strong>{pct(data.payment_success_rate)}</strong>
              <span>{nf.format(data.unique_customers)} مشتری یکتا</span>
            </article>
          </section>
          <div className="accountingMainGrid">
            <section className="panel accountingTrend">
              <div className="sectionTitleRow">
                <div>
                  <small className="eyebrow">روند درآمد</small>
                  <h3>گردش فروش روزانه</h3>
                </div>
                <b>{toman(data.sales)}</b>
              </div>
              <FinancialBars rows={data.daily} />
            </section>
            <section className="panel accountingProfit">
              <h3>صورت سود مدیریتی</h3>
              <div>
                <span>
                  فروش کالا <b>{toman(data.tracked_product_revenue)}</b>
                </span>
                <span>
                  بهای خرید رهگیری‌شده <b>- {toman(data.tracked_cost)}</b>
                </span>
                <span className="profitLine">
                  حاشیه سود ناخالص <b>{toman(data.estimated_gross_margin)}</b>
                </span>
                <span>
                  تخفیف‌ها <b>{toman(data.discounts)}</b>
                </span>
                <span>
                  درآمد ارسال <b>{toman(data.shipping_income)}</b>
                </span>
                <span>
                  درآمد گارانتی <b>{toman(data.warranty_revenue)}</b>
                </span>
                <span>
                  لغو/بازگشت <b>{toman(data.refunds_or_cancelled)}</b>
                </span>
              </div>
              <small>پوشش بهای خرید: {pct(data.cost_coverage_percent)}</small>
            </section>
          </div>
          <div className="accountingThree">
            <section className="panel">
              <h3>وضعیت نقد و پرداخت</h3>
              {data.payment_methods.map((r) => (
                <div className="financeListRow" key={r.method}>
                  <span>
                    {labels[r.method] || r.method}
                    <small>{nf.format(r.count)} تراکنش</small>
                  </span>
                  <b>{toman(r.amount)}</b>
                </div>
              ))}
            </section>
            <section className="panel">
              <h3>تسویه فروشندگان</h3>
              {data.settlement_statuses.map((r) => (
                <div className="financeListRow" key={r.status}>
                  <span>
                    {labels[r.status] || r.status}
                    <small>{nf.format(r.count)} رکورد</small>
                  </span>
                  <b>{toman(r.amount)}</b>
                </div>
              ))}
            </section>
            <section className="panel">
              <h3>ریسک و عملیات</h3>
              <div className="riskMatrix">
                <span>
                  <b>{nf.format(data.low_stock)}</b>
                  <small>کم‌موجود</small>
                </span>
                <span>
                  <b>{nf.format(data.out_of_stock_offers)}</b>
                  <small>ناموجود</small>
                </span>
                <span>
                  <b>{nf.format(data.return_requests)}</b>
                  <small>درخواست مرجوعی</small>
                </span>
                <span>
                  <b>{nf.format(data.auto_pricing_products)}</b>
                  <small>قیمت‌گذاری خودکار</small>
                </span>
              </div>
            </section>
          </div>
          <div className="accountingMainGrid">
            <section className="panel">
              <div className="sectionTitleRow">
                <h3>محصولات درآمدساز</h3>
              </div>
              {data.top_products.slice(0, 8).map((r, i) => (
                <div className="rankRow" key={`${r.product_name}-${i}`}>
                  <i>{nf.format(i + 1)}</i>
                  <div>
                    <b>{r.product_name}</b>
                    <small>
                      {nf.format(r.units)} عدد · {r.sku || "بدون SKU"}
                    </small>
                  </div>
                  <strong>{toman(r.revenue)}</strong>
                </div>
              ))}
            </section>
            <section className="panel">
              <div className="sectionTitleRow">
                <h3>فروشندگان برتر</h3>
              </div>
              {data.top_sellers.slice(0, 8).map((r, i) => (
                <div className="rankRow" key={r.seller_id}>
                  <i>{nf.format(i + 1)}</i>
                  <div>
                    <b>{r.seller_name}</b>
                    <small>{nf.format(r.units)} عدد</small>
                  </div>
                  <strong>{toman(r.revenue)}</strong>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
      <LedgerWorkbench />
    </div>
  );
}
