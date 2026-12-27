"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminContents, deleteContent, forceDeleteContent, restoreContent, type ContentRow } from "@/lib/api";

const statusLabels: Record<string, string> = { draft: "پیش‌نویس", pending_review: "در انتظار بررسی", approved: "بررسی‌شده", published: "منتشرشده", scheduled: "زمان‌بندی‌شده", archived: "بایگانی" };

type ViewMode = "active" | "trash";

export default function Posts() {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [query, setQuery] = useState(""); const [status, setStatus] = useState(""); const [view, setView] = useState<ViewMode>("active");
  const [loading, setLoading] = useState(true); const [message, setMessage] = useState("");
  const load = async () => { setLoading(true); try { const payload = await adminContents({ type: "post", q: query, status: view === "active" ? status : undefined, trash: view === "trash" ? "only" : undefined, per_page: 60 }); setRows(payload.data); } catch (error) { setRows([]); setMessage(error instanceof Error ? error.message : "دریافت نوشته‌ها انجام نشد."); } finally { setLoading(false); } };
  useEffect(() => { const id = window.setTimeout(() => void load(), 220); return () => window.clearTimeout(id); }, [query, status, view]);
  const trash = async (row: ContentRow) => { if (!confirm(`«${row.title}» به سطل زباله منتقل شود؟`)) return; await deleteContent(row.id); await load(); };
  const restore = async (row: ContentRow) => { await restoreContent(row.id); await load(); };
  const force = async (row: ContentRow) => { if (!confirm("حذف دائمی قابل بازگشت نیست. ادامه می‌دهید؟")) return; await forceDeleteContent(row.id); await load(); };

  return <div className="page wide editorialAdminV4"><div className="pageHead"><div><small>تحریریه</small><h1>تحریریه و نوشته‌ها</h1><p>انتشار، عملکرد محتوا، بازدید، پسند و مدیریت سطل زباله.</p></div><Link className="primary" href="/content/posts/new">نوشته جدید</Link></div>
    {message ? <button type="button" className="inlineNotice" onClick={() => setMessage("")}>{message}</button> : null}
    <div className="contentViewTabs"><button type="button" className={view === "active" ? "active" : ""} onClick={() => setView("active")}>نوشته‌ها</button><button type="button" className={view === "trash" ? "active" : ""} onClick={() => setView("trash")}>سطل زباله</button></div>
    <div className="filters"><input placeholder="جستجو عنوان نوشته…" value={query} onChange={(event) => setQuery(event.target.value)}/>{view === "active" ? <select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">همه وضعیت‌ها</option><option value="published">منتشرشده</option><option value="draft">پیش‌نویس</option><option value="pending_review">در انتظار بررسی</option></select> : null}</div>
    <div className="table editorialTable"><div className="tr editorialTr th"><span>عنوان</span><span>نویسنده</span><span>آخرین ویرایشگر</span><span>وضعیت</span><span>بازدید</span><span>پسند</span><span>آخرین تغییر</span><span>عملیات</span></div>{rows.map(row => <div className="tr editorialTr" key={row.id}><span><Link href={`/content/posts/${row.id}`}><b>{row.title}</b><small>/{row.slug}</small></Link></span><span>{row.author?.name || "تحریریه"}</span><span>{row.last_editor?.name || row.author?.name || "—"}</span><span><em className={`statusBadge ${row.status}`}>{view === "trash" ? "حذف‌شده" : statusLabels[row.status] || row.status}</em></span><span><b>{(row.views_count || 0).toLocaleString("fa-IR")}</b></span><span><b>{(row.likes_count || 0).toLocaleString("fa-IR")}</b></span><span>{row.updated_at ? new Intl.DateTimeFormat("fa-IR").format(new Date(row.updated_at)) : "—"}</span><span className="rowActions">{view === "active" ? <><Link className="rowAction" href={`/content/posts/${row.id}`}>ویرایش</Link><button type="button" className="rowAction dangerAction" onClick={() => void trash(row)}>سطل زباله</button></> : <><button type="button" className="rowAction" onClick={() => void restore(row)}>بازیابی</button><button type="button" className="rowAction dangerAction" onClick={() => void force(row)}>حذف دائمی</button></>}</span></div>)}</div>
    {loading ? <div className="emptyState">در حال دریافت نوشته‌ها…</div> : null}{!loading && !rows.length ? <div className="emptyState">{view === "trash" ? "سطل زباله خالی است." : "هنوز نوشته‌ای ثبت نشده است."}</div> : null}
  </div>;
}
