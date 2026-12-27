"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { MoneyInput } from "@/components/MoneyInput";
import { Icon } from "@/components/Icon";
import { money } from "@/lib/status";
import {
  ApiValidationError,
  createWarranty,
  deleteWarranty,
  updateWarranty,
  warranties,
  type WarrantyRow,
} from "@/lib/api";

const initialWarranty = {
  name: "",
  code: "",
  provider_name: "",
  description: "",
  duration_months: 18 as number | null,
  pricing_type: "fixed" as WarrantyRow["pricing_type"],
  amount: 0,
  min_amount: null as number | null,
  max_amount: null as number | null,
  is_active: true,
  position: 0,
};

export default function WarrantiesPage() {
  const [rows, setRows] = useState<WarrantyRow[]>([]);
  const [form, setForm] = useState<Partial<WarrantyRow> | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ text: "", error: false });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const title = useRef<HTMLHeadingElement>(null);

  const searchTerm = search.trim().toLocaleLowerCase("fa-IR");
  const filtered = rows.filter((row) =>
    (status === "all" || row.is_active === (status === "active")) &&
    [row.name, row.code, row.provider_name].some((value) =>
      value?.toLocaleLowerCase("fa-IR").includes(searchTerm),
    ),
  );

  useEffect(() => {
    let active = true;
    warranties().then((result) => {
      if (active) setRows(result);
    }).catch((error: unknown) => {
      if (active) setNotice({
        text: error instanceof Error ? error.message : "دریافت گارانتی‌ها انجام نشد.",
        error: true,
      });
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const formOpen = form !== null;
  useEffect(() => {
    if (formOpen) title.current?.focus();
  }, [formOpen]);

  function start(row?: WarrantyRow) {
    setErrors({});
    setNotice({ text: "", error: false });
    setForm(row ? { ...row } : initialWarranty);
  }

  function capture(error: unknown, fallback: string) {
    if (error instanceof ApiValidationError) setErrors(error.errors);
    setNotice({ text: error instanceof Error ? error.message : fallback, error: true });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || busy) return;
    setErrors({});
    setNotice({ text: "", error: false });
    if (form.min_amount != null && form.max_amount != null && form.min_amount > form.max_amount) {
      setErrors({ max_amount: ["سقف قیمت باید از حداقل قیمت کمتر نباشد."] });
      return;
    }
    setBusy(true);
    try {
      const saved = form.id ? await updateWarranty(form.id, form) : await createWarranty(form);
      setRows((current) => [...current.filter((row) => row.id !== saved.id), saved]
        .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name, "fa-IR")));
      setForm(null);
      setNotice({ text: "گارانتی ذخیره شد.", error: false });
    } catch (error) {
      capture(error, "گارانتی ذخیره نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: WarrantyRow) {
    if (busy || !confirm(`گارانتی «${row.name}» حذف شود؟`)) return;
    setBusy(true);
    try {
      await deleteWarranty(row.id);
      setRows((current) => current.filter((item) => item.id !== row.id));
      if (form?.id === row.id) setForm(null);
      setNotice({ text: "گارانتی حذف شد.", error: false });
    } catch (error) {
      capture(error, "حذف گارانتی انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  function fieldError(key: string) {
    return errors[key]?.[0]
      ? <small className="invalid-feedback" role="alert">{errors[key][0]}</small>
      : null;
  }

  return (
    <div className="page wide warrantyWorkspace">
      <div className="pageHead">
        <div><h1>مدیریت گارانتی‌ها</h1><p>طرح‌های پوشش، شرکت‌های ارائه‌دهنده و قواعد قیمت‌گذاری</p></div>
        <button type="button" className="primary" disabled={busy || formOpen} onClick={() => start()}>
          <Icon name="plus" /> گارانتی جدید
        </button>
      </div>
      {notice.text ? <p role={notice.error ? "alert" : "status"} className={`inlineNotice ${notice.error ? "error" : ""}`}>{notice.text}</p> : null}
      {form ? (
        <form className="editorSection inlineCrudForm" onSubmit={save}>
          <header>
            <h2 ref={title} tabIndex={-1}>{form.id ? `ویرایش ${form.name}` : "گارانتی جدید"}</h2>
            <button type="button" className="secondary" disabled={busy} onClick={() => setForm(null)}>بستن فرم</button>
          </header>
          <fieldset disabled={busy} className="warrantyFields">
            <div className="formGrid three">
              <label>نام گارانتی<input required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} />{fieldError("name")}</label>
              <label>کد گارانتی<input required dir="ltr" value={form.code || ""} onChange={(e) => setForm({ ...form, code: e.target.value })} />{fieldError("code")}</label>
              <label>شرکت ارائه‌دهنده<input value={form.provider_name || ""} onChange={(e) => setForm({ ...form, provider_name: e.target.value })} />{fieldError("provider_name")}</label>
              <label>مدت پوشش (ماه)<input type="number" min="0" value={form.duration_months ?? ""} onChange={(e) => setForm({ ...form, duration_months: e.target.value === "" ? null : e.target.valueAsNumber })} />{fieldError("duration_months")}</label>
              <label>نوع قیمت‌گذاری
                <select value={form.pricing_type || "fixed"} onChange={(e) => setForm({ ...form, pricing_type: e.target.value as WarrantyRow["pricing_type"] })}>
                  <option value="fixed">مبلغ ثابت</option><option value="percent">درصد قیمت کالا</option>
                </select>
                {fieldError("pricing_type")}
              </label>
              <label>
                {form.pricing_type === "percent" ? "درصد قیمت کالا" : "مبلغ ثابت"}
                {form.pricing_type === "percent"
                  ? <input type="number" min="0" value={form.amount ?? 0} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
                  : <MoneyInput value={form.amount} onValueChange={(amount) => setForm({ ...form, amount: amount ?? 0 })} />}
                {fieldError("amount")}
              </label>
              {form.pricing_type === "percent" ? (
                <>
                  <label>حداقل مبلغ<MoneyInput value={form.min_amount} onValueChange={(min_amount) => setForm({ ...form, min_amount })} />{fieldError("min_amount")}</label>
                  <label>سقف مبلغ<MoneyInput value={form.max_amount} onValueChange={(max_amount) => setForm({ ...form, max_amount })} />{fieldError("max_amount")}</label>
                </>
              ) : null}
              <label>اولویت نمایش<input type="number" min="0" value={form.position ?? 0} onChange={(e) => setForm({ ...form, position: Number(e.target.value) })} />{fieldError("position")}</label>
            </div>
            <label>شرایط پوشش<textarea rows={4} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />{fieldError("description")}</label>
            <label className="switchRow"><input type="checkbox" checked={Boolean(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /><span>فعال و قابل انتخاب برای کالاها</span></label>
            <button className="primary" type="submit">{busy ? "در حال ذخیره…" : "ذخیره گارانتی"}</button>
          </fieldset>
        </form>
      ) : (
        <section className="workspaceCard warrantyRegistry" aria-label="فهرست گارانتی‌ها">
          <div className="warrantyFilters">
            <label>جستجو<input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="نام، کد یا شرکت" /></label>
            <label>وضعیت
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="all">همه</option><option value="active">فعال</option><option value="inactive">غیرفعال</option>
              </select>
            </label>
            <span role="status">{filtered.length.toLocaleString("fa-IR")} گارانتی</span>
          </div>
          <div className="workspaceTableWrap">
            <table className="workspaceTable">
              <thead><tr><th>گارانتی</th><th>ارائه‌دهنده</th><th>پوشش</th><th>قیمت‌گذاری</th><th>وضعیت</th><th>عملیات</th></tr></thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td><b>{row.name}</b><small><bdi>{row.code}</bdi></small></td>
                    <td>{row.provider_name || "—"}</td>
                    <td>{row.duration_months ? `${row.duration_months.toLocaleString("fa-IR")} ماه` : "—"}</td>
                    <td>
                      {row.pricing_type === "percent" ? `${row.amount.toLocaleString("fa-IR")}٪ قیمت کالا` : money(row.amount)}
                      {row.min_amount != null ? <small>حداقل {money(row.min_amount)}</small> : null}
                      {row.max_amount != null ? <small>سقف {money(row.max_amount)}</small> : null}
                    </td>
                    <td><span className="workspaceBadge">{row.is_active ? "فعال" : "غیرفعال"}</span></td>
                    <td>
                      <button type="button" className="secondary" disabled={busy} onClick={() => start(row)}>ویرایش</button>{" "}
                      <button type="button" className="rowAction dangerAction" disabled={busy} onClick={() => void remove(row)}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length ? <p className="workspaceEmpty">{loading ? "در حال دریافت گارانتی‌ها…" : notice.error ? notice.text : "گارانتی مطابق فیلتر پیدا نشد."}</p> : null}
          </div>
        </section>
      )}
    </div>
  );
}
