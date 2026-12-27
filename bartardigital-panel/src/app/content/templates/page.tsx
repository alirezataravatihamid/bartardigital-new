"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Icon } from "@/components/Icon";

interface ContentTemplate { id: string; name: string; key: string; is_active: boolean; blocks: unknown[]; settings?: Record<string, unknown> | null; }
const blank = { name: "", key: "", blocksText: "[]", is_active: true };

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<ContentTemplate[]>([]);
  const [editing, setEditing] = useState<ContentTemplate | null>(null);
  const [form, setForm] = useState(blank);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const load = () => api<{ data: ContentTemplate[] }>("/admin/templates").then((response) => setTemplates(response.data)).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "دریافت قالب‌ها انجام نشد."));
  useEffect(() => { void load(); }, []);
  function start(template?: ContentTemplate) { setEditing(template || null); setForm(template ? { name: template.name, key: template.key, blocksText: JSON.stringify(template.blocks || [], null, 2), is_active: template.is_active } : blank); setOpen(true); }
  async function save(event: FormEvent) { event.preventDefault(); try { const blocks = JSON.parse(form.blocksText); await api(editing ? `/admin/templates/${editing.id}` : "/admin/templates", { method: editing ? "PUT" : "POST", body: JSON.stringify({ name: form.name, key: form.key, blocks, settings: {}, is_active: form.is_active }) }); await load(); setOpen(false); setMessage("قالب محتوا ذخیره شد."); } catch (error) { setMessage(error instanceof Error ? error.message : "JSON بلوک‌ها معتبر نیست."); } }
  async function remove(template: ContentTemplate) { if (!confirm(`قالب ${template.name} حذف شود؟`)) return; try { await api(`/admin/templates/${template.id}`, { method: "DELETE" }); await load(); } catch (error) { setMessage(error instanceof Error ? error.message : "حذف انجام نشد."); } }
  return <div className="page"><div className="pageHead"><div><small>قالب‌های محتوا</small><h1>قالب‌های محتوا</h1><p>ساختار اولیه بلوک‌های نوشته و برگه را نگهداری کنید.</p></div><button type="button" className="primary" onClick={() => start()}>قالب جدید</button></div><section className="table"><div className="tr th"><span>نام</span><span>کلید</span><span>بلوک‌ها</span><span>عملیات</span></div>{templates.map((template) => <div className="tr" key={template.id}><span><b>{template.name}</b></span><code>{template.key}</code><span>{template.blocks.length.toLocaleString("fa-IR")}</span><span>{template.is_active ? "فعال" : "غیرفعال"} <button type="button" className="rowAction" onClick={() => start(template)}>ویرایش</button> <button type="button" className="rowAction dangerAction" onClick={() => remove(template)}>حذف</button></span></div>)}{!templates.length ? <div className="emptyState">قالب محتوایی ساخته نشده است.</div> : null}</section>{open ? <div className="inlineEditorHost"><form className="editorSection inlineCrudForm" onSubmit={save}><div className="sectionTitleRow"><h3>{editing ? "ویرایش قالب" : "قالب جدید"}</h3><button className="iconButton" type="button" onClick={() => setOpen(false)} aria-label="بستن"><Icon name="close"/></button></div><label>نام<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label><label>کلید<input dir="ltr" value={form.key} onChange={(event) => setForm({ ...form, key: event.target.value })} required /></label><label>بلوک‌ها (JSON)<textarea dir="ltr" rows={12} value={form.blocksText} onChange={(event) => setForm({ ...form, blocksText: event.target.value })} /></label><label className="checkLabel"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} /> فعال</label><button className="primary" type="submit">ذخیره</button></form></div> : null}{message ? <button type="button" className="toast" onClick={() => setMessage("")}>{message}</button> : null}</div>;
}
