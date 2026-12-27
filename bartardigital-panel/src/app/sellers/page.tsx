"use client";

import { FormEvent, useEffect, useState } from "react";
import { createSeller, deleteSeller, SellerRow, sellers, updateSeller } from "@/lib/api";
import { MediaLibraryInline } from "@/components/MediaLibraryInline";
import { Icon } from "@/components/Icon";

const blank: Partial<SellerRow> = { name: "", slug: "", status: "active", commission_rate: 0, logo_path: "", description: "", owner_name: "", owner_email: "", owner_mobile: "", owner_password: "" };
const statusLabel: Record<string, string> = { active: "فعال", pending: "در انتظار", suspended: "تعلیق" };

export default function SellersPage() {
  const [rows, setRows] = useState<SellerRow[]>([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<Partial<SellerRow>>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState("");

  const load = () => sellers(query).then((response) => setRows(response.data)).catch(() => setToast("دریافت فروشندگان انجام نشد."));
  useEffect(() => { void load(); }, [query]);

  function start(row?: SellerRow) {
    setEditing(row?.id || null);
    setForm(row ? { ...row, owner_password: "" } : blank);
    setOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      editing ? await updateSeller(editing, form) : await createSeller(form);
      await load();
      setOpen(false);
      setToast("فروشنده ذخیره شد.");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "ذخیره انجام نشد.");
    }
  }

  async function remove(row: SellerRow) {
    if (!confirm(`فروشنده ${row.name} حذف شود؟`)) return;
    try { await deleteSeller(row.id); await load(); } catch (error) { setToast(error instanceof Error ? error.message : "حذف انجام نشد."); }
  }

  return <div className="page">
    <div className="pageHead"><div><small>بازار فروشندگان</small><h1>مدیریت فروشندگان</h1><p>فروشگاه، مالک حساب، کمیسیون و پیشنهادهای فروش را مدیریت کنید.</p></div><button type="button" className="primary" onClick={() => start()}>فروشنده جدید</button></div>
    <div className="filters"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="نام، ایمیل یا موبایل فروشنده…" /></div>
    <section className="table">
      <div className="tr th"><span>فروشنده</span><span>تماس</span><span>کمیسیون</span><span>وضعیت</span></div>
      {rows.map((row) => <div className="tr" key={row.id}><span className="sellerAdminIdentity"><i>{row.logo_path ? <img loading="lazy" decoding="async" src={row.logo_path} alt={row.name} /> : "BD"}</i><span><b>{row.name}</b><small>{row.legal_name || row.slug}</small></span></span><span>{row.mobile || "—"}<small>{row.email || ""}</small></span><span>{Number(row.commission_rate).toLocaleString("fa-IR")}٪<small>{Number(row.satisfaction_rate || 0).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪ رضایت · <Icon name="star"/> {Number(row.rating_average || 0).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}</small></span><span>{statusLabel[row.status] || row.status} · {row.offers_count || 0} پیشنهاد · {row.users_count || 0} کاربر <button type="button" className="rowAction" onClick={() => start(row)}>ویرایش</button> <button type="button" className="rowAction dangerAction" onClick={() => remove(row)}>حذف</button></span></div>)}
      {!rows.length ? <div className="emptyState">فروشنده‌ای ثبت نشده است.</div> : null}
    </section>
    {open ? <div className="inlineEditorHost"><form className="editorSection inlineCrudForm" onSubmit={save}>
      <div className="sectionTitleRow"><h3>{editing ? "ویرایش فروشنده" : "فروشنده جدید"}</h3><button type="button" className="iconButton" onClick={() => setOpen(false)} aria-label="بستن"><Icon name="close"/></button></div>
      <div className="formGrid">
        <label>نام فروشگاه<input value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
        <label>نام حقوقی<input value={form.legal_name || ""} onChange={(event) => setForm({ ...form, legal_name: event.target.value })} /></label>
        <label className="fullSpan">توضیح کوتاه فروشگاه<textarea rows={3} value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <label>موبایل فروشگاه<input dir="ltr" value={form.mobile || ""} onChange={(event) => setForm({ ...form, mobile: event.target.value })} /></label>
        <label>ایمیل فروشگاه<input dir="ltr" type="email" value={form.email || ""} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label>درصد کمیسیون<input type="number" min="0" max="100" value={form.commission_rate || 0} onChange={(event) => setForm({ ...form, commission_rate: Number(event.target.value) })} /></label>
        <label>وضعیت<select value={form.status || "active"} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="active">فعال</option><option value="pending">در انتظار</option><option value="suspended">تعلیق</option></select></label>
        {!editing ? <>
          <label>نام مالک<input value={form.owner_name || ""} onChange={(event) => setForm({ ...form, owner_name: event.target.value })} /></label>
          <label>ایمیل ورود مالک<input dir="ltr" type="email" value={form.owner_email || ""} onChange={(event) => setForm({ ...form, owner_email: event.target.value })} placeholder="ایمیل مالک" /></label>
          <label>موبایل ورود مالک<input dir="ltr" value={form.owner_mobile || ""} onChange={(event) => setForm({ ...form, owner_mobile: event.target.value })} /></label>
          <label>رمز ورود مالک<input dir="ltr" type="password" minLength={8} value={form.owner_password || ""} onChange={(event) => setForm({ ...form, owner_password: event.target.value })} required={Boolean(form.owner_email || form.owner_mobile)} /></label>
        </> : null}
      </div>
      <div className="sellerLogoPicker"><b>لوگوی فروشگاه</b><small>در کارت فروشنده و صفحه محصول نمایش داده می‌شود.</small><MediaLibraryInline selectedUrls={form.logo_path ? [form.logo_path] : []} onUse={(items) => setForm({ ...form, logo_path: items[0]?.url || "" })} /></div>
      {!editing ? <p className="helperText">با واردکردن ایمیل یا موبایل مالک، حساب پنل فروشنده و نقش‌های لازم خودکار ساخته می‌شود.</p> : null}
      <button className="primary" type="submit">ذخیره</button>
    </form></div> : null}
    {toast ? <button type="button" className="toast" onClick={() => setToast("")}>{toast}</button> : null}
  </div>;
}
