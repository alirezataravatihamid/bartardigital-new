"use client";

import { useEffect, useState } from "react";
import { api, Paginated } from "@/lib/api";
import { Icon } from "@/components/Icon";

interface Subscriber { id: string; email: string; name?: string | null; status: string; confirmed_at?: string | null; created_at?: string | null; }

export default function NewsletterPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => { api<Paginated<Subscriber>>("/admin/newsletter/subscribers?per_page=100").then((response) => setSubscribers(response.data)).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "دریافت اعضا انجام نشد.")); }, []);
  function exportCsv() { const rows = [["name", "email", "status", "confirmed_at"], ...subscribers.map((item) => [item.name || "", item.email, item.status, item.confirmed_at || ""])]; const csv = "\uFEFF" + rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n"); const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = "newsletter-subscribers.csv"; link.click(); URL.revokeObjectURL(url); }
  return <div className="page"><div className="pageHead"><div><small>بازاریابی محتوا</small><h1>خبرنامه</h1><p>اعضای خبرنامه و وضعیت پذیرش ایمیل.</p></div><button className="primary" type="button" onClick={exportCsv} disabled={!subscribers.length}><Icon name="download"/> خروجی CSV</button></div><section className="table"><div className="tr th"><span>نام</span><span>ایمیل</span><span>وضعیت</span><span>پذیرش</span></div>{subscribers.map((subscriber) => <div className="tr" key={subscriber.id}><span>{subscriber.name || "—"}</span><span>{subscriber.email}</span><span>{subscriber.status}</span><span>{subscriber.confirmed_at ? new Date(subscriber.confirmed_at).toLocaleDateString("fa-IR") : "در انتظار"}</span></div>)}{!subscribers.length ? <div className="emptyState">عضوی در خبرنامه ثبت نشده است.</div> : null}</section>{message ? <button type="button" className="toast" onClick={() => setMessage("")}>{message}</button> : null}</div>;
}
