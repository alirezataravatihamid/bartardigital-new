"use client";

import { useEffect, useState } from "react";
import { api, Paginated } from "@/lib/api";

interface CommentRow { id: string; author_name: string; author_email?: string | null; body: string; status: string; created_at: string; content?: { id: string; title: string; slug: string } | null; }
const labels: Record<string, string> = { pending: "در انتظار", approved: "نمایش‌داده‌شده", spam: "جفنگ", trash: "زباله‌دان" };

export default function CommentsPage() {
  const [rows, setRows] = useState<CommentRow[]>([]);
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");
  const load = () => api<Paginated<CommentRow>>(`/admin/comments?status=${encodeURIComponent(status)}`).then((result) => setRows(result.data)).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "دریافت دیدگاه‌ها انجام نشد."));
  useEffect(() => { void load(); }, [status]);
  async function moderate(id: string, nextStatus: string) { try { await api(`/admin/comments/${id}`, { method: "PATCH", body: JSON.stringify({ status: nextStatus }) }); await load(); setMessage("وضعیت دیدگاه به‌روزرسانی شد."); } catch (error) { setMessage(error instanceof Error ? error.message : "به‌روزرسانی انجام نشد."); } }
  return <div className="page"><div className="pageHead"><div><small>دیدگاه‌ها</small><h1>دیدگاه‌های وبلاگ</h1><p>پذیرش، رد، جفنگ و زباله‌دان دیدگاه‌های نوشته‌ها.</p></div></div><div className="filters"><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">همه وضعیت‌ها</option>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div><section className="table"><div className="tr th"><span>نویسنده</span><span>دیدگاه</span><span>محتوا</span><span>عملیات</span></div>{rows.map((row) => <div className="tr" key={row.id}><span><b>{row.author_name}</b><small>{row.author_email || "—"}</small></span><span>{row.body}<small>{new Date(row.created_at).toLocaleDateString("fa-IR")}</small></span><span>{row.content?.title || "محتوای حذف‌شده"}<small>{labels[row.status] || row.status}</small></span><span><button type="button" className="rowAction" onClick={() => moderate(row.id, "approved")}>پذیرش</button> <button type="button" className="rowAction" onClick={() => moderate(row.id, "pending")}>انتظار</button> <button type="button" className="rowAction" onClick={() => moderate(row.id, "spam")}>جفنگ</button> <button type="button" className="rowAction dangerAction" onClick={() => moderate(row.id, "trash")}>زباله‌دان</button></span></div>)}{!rows.length ? <div className="emptyState">دیدگاهی در این وضعیت وجود ندارد.</div> : null}</section>{message ? <button type="button" className="toast" onClick={() => setMessage("")}>{message}</button> : null}</div>;
}
