"use client";

import { FormEvent, useState } from "react";
import type { ProductQuestion } from "@/types/api";
import { api } from "@/lib/api";

export function ProductQuestions({ productId, initial }: { productId: string; initial: ProductQuestion[] }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await api.submitQuestion(productId, { author_name: String(form.get("author_name") || ""), author_email: String(form.get("author_email") || ""), body: String(form.get("body") || "") });
      setMessage(response.message); event.currentTarget.reset();
    } catch (error) { setMessage(error instanceof Error ? error.message : "ثبت پرسش انجام نشد."); }
    finally { setBusy(false); }
  }
  return <div className="questionsLayout">
    <form className="questionForm" onSubmit={submit}><h3>پرسش درباره این کالا</h3><p>پرسش دقیق بنویسید تا فروشنده یا تیم برتر دیجیتال پاسخ دهد.</p><input name="author_name" required placeholder="نام شما" /><input name="author_email" type="email" placeholder="ایمیل (اختیاری)" /><textarea name="body" required minLength={10} placeholder="پرسش خود را بنویسید…" /><button className="primary" disabled={busy}>{busy ? "در حال ارسال…" : "ثبت پرسش"}</button>{message ? <small className="formMessage">{message}</small> : null}</form>
    <div className="questionList">{initial.map((question) => <article key={question.id}><div className="questionBody"><i>؟</i><div><b>{question.author_name}</b><p>{question.body}</p><small>{question.created_at ? new Date(question.created_at).toLocaleDateString("fa-IR") : ""}</small></div></div>{question.answers.map((answer) => <div className={`questionAnswer ${answer.is_official ? "official" : ""}`} key={answer.id}><i>↳</i><div><b>{answer.author_name}{answer.is_official ? <em>پاسخ رسمی</em> : null}</b><p>{answer.body}</p></div></div>)}</article>)}{!initial.length ? <div className="emptyMini">هنوز پرسشی ثبت نشده؛ اولین نفر باشید.</div> : null}</div>
  </div>;
}
