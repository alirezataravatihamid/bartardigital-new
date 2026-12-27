"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ProductReview } from "@/types/api";
import { Icon } from "./Icon";

function Stars({ rating }: { rating: number }) {
  return <span className="ratingStars" aria-label={`${rating} از ۵ ستاره`}>{Array.from({ length: 5 }, (_, index) => <Icon name="star" className={index < rating ? "active" : ""} key={index}/>)}</span>;
}

export function ProductReviews({ productId, enabled = true }: { productId: string; enabled?: boolean }) {
  const [rows, setRows] = useState<ProductReview[]>([]);
  const [summary, setSummary] = useState({ average: 0, count: 0 });
  const [form, setForm] = useState({ author_name: "", author_email: "", rating: 5, title: "", body: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { api.productReviews(productId).then(response => { setRows(response.data || []); setSummary(response.summary || { average: 0, count: 0 }); }).catch(() => setRows([])); }, [productId]);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setMessage(""); setError(""); try { const response = await api.submitReview(productId, { author_name: form.author_name, author_email: form.author_email || undefined, rating: form.rating, title: form.title || undefined, body: form.body }); setMessage(response.message); setForm({ author_name: "", author_email: "", rating: 5, title: "", body: "" }); } catch (reason) { setError(reason instanceof Error ? reason.message : "ثبت دیدگاه انجام نشد."); } finally { setBusy(false); } }
  return <section className="productReviewsSection"><div className="sectionHead"><div><small>نظر خریداران</small><h2>دیدگاه‌ها و امتیاز محصول</h2></div><div className="reviewSummary"><strong>{summary.average.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}</strong><span>از ۵ · {summary.count.toLocaleString("fa-IR")} دیدگاه</span></div></div><div className="productReviewsLayout"><div className="productReviewList">{rows.length ? rows.map(review => <article className="productReviewItem" key={review.id}><div><Stars rating={review.rating}/>{review.is_verified_purchase ? <em><Icon name="check"/>خرید ثبت‌شده</em> : null}</div>{review.title ? <h3>{review.title}</h3> : null}<p>{review.body}</p><small>{review.author_name}</small></article>) : <div className="emptyState">هنوز دیدگاهی برای این محصول منتشر نشده است.</div>}</div>{enabled ? <form className="reviewForm" onSubmit={submit}><h3>ثبت دیدگاه</h3><p>دیدگاه پس از بررسی مدیر منتشر می‌شود.</p><label>نام شما<input value={form.author_name} onChange={event => setForm({ ...form, author_name: event.target.value })} required/></label><label>ایمیل<input type="email" dir="ltr" value={form.author_email} onChange={event => setForm({ ...form, author_email: event.target.value })}/></label><label>امتیاز<select value={form.rating} onChange={event => setForm({ ...form, rating: Number(event.target.value) })}>{[5,4,3,2,1].map(rating => <option key={rating} value={rating}>{rating.toLocaleString("fa-IR")} ستاره</option>)}</select></label><label>عنوان<input value={form.title} onChange={event => setForm({ ...form, title: event.target.value })}/></label><label>متن دیدگاه<textarea rows={5} value={form.body} onChange={event => setForm({ ...form, body: event.target.value })} required/></label>{message ? <div className="accountMessage">{message}</div> : null}{error ? <div className="accountError">{error}</div> : null}<button className="primary" disabled={busy}>{busy ? "در حال ارسال…" : "ارسال دیدگاه"}</button></form> : <div className="emptyState">ثبت دیدگاه برای این محصول غیرفعال است.</div>}</div></section>;
}
