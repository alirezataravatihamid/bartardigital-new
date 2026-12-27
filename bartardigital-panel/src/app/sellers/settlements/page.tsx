"use client";

import { FormEvent, useEffect, useMemo, useCallback, useState } from "react";
import { MoneyInput } from "@/components/MoneyInput";
import { PersianDateTimePicker } from "@/components/PersianDateTimePicker";
import {
  adminSellerSettlements,
  createSellerSettlement,
  sellerSettlementPreview,
  sellers,
  updateAdminSellerSettlement,
  type AdminSettlementPreview,
  type SellerRow,
  type SellerSettlementRow,
} from "@/lib/api";

const toman = (value?: number | null) =>
  `${new Intl.NumberFormat("fa-IR").format(Number(value || 0))} تومان`;
const faDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("fa-IR") : "—";
const statuses: Record<string, string> = {
  pending: "در انتظار بررسی",
  approved: "آماده پرداخت",
  paid: "پرداخت‌شده",
  cancelled: "لغوشده",
};

type Draft = {
  seller_id: string;
  gross_amount: number;
  adjustment_amount: number;
  period_from: string;
  period_to: string;
  due_at: string;
  note: string;
};
const blank: Draft = {
  seller_id: "",
  gross_amount: 0,
  adjustment_amount: 0,
  period_from: "",
  period_to: "",
  due_at: "",
  note: "",
};

export default function SellerSettlementsPage() {
  const [rows, setRows] = useState<SellerSettlementRow[]>([]);
  const [sellerRows, setSellerRows] = useState<SellerRow[]>([]);
  const [preview, setPreview] = useState<AdminSettlementPreview | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      Promise.all([adminSellerSettlements({ status, q: query }), sellers("")])
        .then(([data, sellerData]) => {
          setRows(data.data || []);
          setSellerRows(sellerData.data || []);
        })
        .catch((e: unknown) =>
          setMessage(
            e instanceof Error ? e.message : "دریافت اطلاعات تسویه انجام نشد.",
          ),
        ),
    [status, query],
  );
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (!draft.seller_id) return;
    let active = true;
    const sellerId = draft.seller_id;
    sellerSettlementPreview(sellerId)
      .then((result) => {
        if (!active) return;
        setPreview(result);
        setDraft((current) =>
          current.seller_id === sellerId
            ? {
                ...current,
                gross_amount: current.gross_amount || result.available_gross,
              }
            : current,
        );
      })
      .catch((e) => {
        if (active)
          setMessage(
            e instanceof Error ? e.message : "محاسبه مانده انجام نشد.",
          );
      });
    return () => {
      active = false;
    };
  }, [draft.seller_id]);

  const calculated = useMemo(() => {
    if (!preview) return { commission: 0, net: 0 };
    const commission = Math.round(
      (Number(draft.gross_amount || 0) * Number(preview.commission_rate || 0)) /
        100,
    );
    return {
      commission,
      net: Math.max(
        0,
        Number(draft.gross_amount || 0) -
          commission +
          Number(draft.adjustment_amount || 0),
      ),
    };
  }, [draft.gross_amount, draft.adjustment_amount, preview]);

  function start() {
    setDraft(blank);
    setPreview(null);
    setOpen(true);
    setMessage("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await createSellerSettlement({
        seller_id: draft.seller_id,
        gross_amount: draft.gross_amount,
        adjustment_amount: draft.adjustment_amount,
        period_from: draft.period_from || null,
        period_to: draft.period_to || null,
        due_at: draft.due_at || null,
        note: draft.note || null,
      });
      setOpen(false);
      setMessage("دوره تسویه ایجاد شد.");
      await load();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "ایجاد تسویه انجام نشد.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function change(
    row: SellerSettlementRow,
    next: "approved" | "paid" | "cancelled",
  ) {
    const question =
      next === "paid"
        ? `پرداخت ${toman(row.net_amount)} برای ${row.seller?.name || "فروشنده"} قطعی شود؟`
        : next === "cancelled"
          ? "این تسویه لغو شود؟"
          : "این تسویه برای پرداخت آماده شود؟";
    if (!confirm(question)) return;
    try {
      await updateAdminSellerSettlement(row.id, { status: next });
      setMessage(
        next === "paid"
          ? "تسویه پرداخت‌شده ثبت شد."
          : "وضعیت تسویه به‌روزرسانی شد.",
      );
      await load();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "به‌روزرسانی تسویه انجام نشد.",
      );
    }
  }

  return (
    <div className="page adminSettlementPage">
      <div className="pageHead">
        <div>
          <small>مالی فروشندگان</small>
          <h1>تسویه فروشندگان</h1>
          <p>
            مانده قطعی فروشندگان، کمیسیون، دوره‌های تسویه و وضعیت پرداخت را
            کنترل کنید.
          </p>
        </div>
        <button type="button" className="primary" onClick={start}>
          ایجاد دوره تسویه
        </button>
      </div>
      <div className="filters settlementFilters">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جست‌وجوی فروشنده یا شماره تسویه…"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">همه وضعیت‌ها</option>
          <option value="pending">در انتظار</option>
          <option value="approved">پذیرفته‌شده</option>
          <option value="paid">پرداخت‌شده</option>
          <option value="cancelled">لغوشده</option>
        </select>
      </div>
      {message ? (
        <button
          type="button"
          className="inlineNotice"
          onClick={() => setMessage("")}
        >
          {message}
        </button>
      ) : null}

      {open ? (
        <form
          className="editorSection inlineCrudForm settlementBuilder"
          onSubmit={save}
        >
          <header>
            <div>
              <small>دوره تسویه جدید</small>
              <h2>ایجاد دوره تسویه</h2>
              <p>
                فقط فروش تکمیل‌شده و پرداخت‌شده که قبلا رزرو نشده، قابل تسویه
                است.
              </p>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={() => setOpen(false)}
            >
              بستن
            </button>
          </header>
          <div className="formGrid three">
            <label>
              فروشنده
              <select
                required
                value={draft.seller_id}
                onChange={(e) => {
                  setPreview(null);
                  setDraft({
                    ...draft,
                    seller_id: e.target.value,
                    gross_amount: 0,
                  });
                }}
              >
                <option value="">انتخاب فروشنده</option>
                {sellerRows.map((row) => (
                  <option value={row.id} key={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              مبلغ ناخالص دوره
              <MoneyInput
                value={draft.gross_amount}
                onValueChange={(value) =>
                  setDraft({ ...draft, gross_amount: value || 0 })
                }
              />
            </label>
            <label>
              تعدیل مثبت/منفی
              <input
                dir="ltr"
                type="number"
                value={draft.adjustment_amount}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    adjustment_amount: Number(e.target.value) || 0,
                  })
                }
              />
            </label>
            <label>
              از تاریخ
              <PersianDateTimePicker
                value={draft.period_from}
                onChange={(value) => setDraft({ ...draft, period_from: value })}
              />
            </label>
            <label>
              تا تاریخ
              <PersianDateTimePicker
                value={draft.period_to}
                onChange={(value) => setDraft({ ...draft, period_to: value })}
              />
            </label>
            <label>
              سررسید پرداخت
              <PersianDateTimePicker
                value={draft.due_at}
                onChange={(value) => setDraft({ ...draft, due_at: value })}
              />
            </label>
            <label className="fullSpan">
              یادداشت
              <textarea
                rows={3}
                value={draft.note}
                onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                placeholder="شماره شبا، توضیح مالی یا یادداشت داخلی…"
              />
            </label>
          </div>
          {preview ? (
            <div className="settlementPreview">
              <div>
                <small>فروش قطعی</small>
                <b>{toman(preview.completed_gross)}</b>
              </div>
              <div>
                <small>قبلا رزرو/تسویه</small>
                <b>{toman(preview.reserved_gross)}</b>
              </div>
              <div>
                <small>ناخالص قابل تسویه</small>
                <b>{toman(preview.available_gross)}</b>
              </div>
              <div>
                <small>کمیسیون این دوره</small>
                <b>{toman(calculated.commission)}</b>
              </div>
              <div className="net">
                <small>خالص پرداختی</small>
                <strong>{toman(calculated.net)}</strong>
              </div>
            </div>
          ) : null}
          <button
            className="primary"
            disabled={busy || !draft.seller_id || draft.gross_amount <= 0}
            type="submit"
          >
            {busy ? "در حال ایجاد…" : "ثبت دوره تسویه"}
          </button>
        </form>
      ) : null}

      <section className="settlementAdminGrid">
        {rows.map((row) => (
          <article className="panel settlementAdminCard" key={row.id}>
            <header>
              <div>
                <small>{row.reference}</small>
                <h3>{row.seller?.name || "فروشنده"}</h3>
              </div>
              <em className={`statusBadge ${row.status}`}>
                {statuses[row.status] || row.status}
              </em>
            </header>
            <div className="settlementMoney">
              <div>
                <small>ناخالص</small>
                <b>{toman(row.gross_amount)}</b>
              </div>
              <span>−</span>
              <div>
                <small>کمیسیون</small>
                <b>{toman(row.commission_amount)}</b>
              </div>
              <span>{row.adjustment_amount >= 0 ? "+" : "−"}</span>
              <div>
                <small>تعدیل</small>
                <b>{toman(Math.abs(row.adjustment_amount || 0))}</b>
              </div>
              <span>=</span>
              <div className="net">
                <small>خالص</small>
                <strong>{toman(row.net_amount)}</strong>
              </div>
            </div>
            <div className="settlementDates">
              <span>
                دوره{" "}
                <b>
                  {faDate(row.period_from)} تا {faDate(row.period_to)}
                </b>
              </span>
              <span>
                سررسید <b>{faDate(row.due_at)}</b>
              </span>
              {row.paid_at ? (
                <span>
                  پرداخت <b>{faDate(row.paid_at)}</b>
                </span>
              ) : null}
            </div>
            {row.note ? <p>{row.note}</p> : null}
            <footer>
              {row.status === "pending" ? (
                <>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => void change(row, "approved")}
                  >
                    ثبت تسویه
                  </button>
                  <button
                    type="button"
                    className="secondary dangerAction"
                    onClick={() => void change(row, "cancelled")}
                  >
                    لغو
                  </button>
                </>
              ) : row.status === "approved" ? (
                <>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => void change(row, "paid")}
                  >
                    ثبت پرداخت
                  </button>
                  <button
                    type="button"
                    className="secondary dangerAction"
                    onClick={() => void change(row, "cancelled")}
                  >
                    لغو
                  </button>
                </>
              ) : (
                <span>
                  {row.status === "paid"
                    ? "پرداخت نهایی شده است."
                    : "این دوره لغو شده است."}
                </span>
              )}
            </footer>
          </article>
        ))}
        {!rows.length ? (
          <div className="panel emptyState">
            رکورد تسویه‌ای با این فیلتر وجود ندارد.
          </div>
        ) : null}
      </section>
    </div>
  );
}
