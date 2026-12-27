"use client";

import { useRemoteData } from "@/lib/useRemoteData";

import { useState, useCallback } from "react";
import {
  answerProductQuestion,
  productQuestions,
  type ProductQuestionRow,
  updateProductQuestion,
} from "@/lib/api";

const emptyRemoteData: ProductQuestionRow[] = [];

export default function ProductQuestionsPage() {
  const [status, setStatus] = useState("");

  const [actionMessage, setMessage] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const {
    data: rows,
    loading,
    reload: load,
    error: requestError,
  } = useRemoteData<ProductQuestionRow[]>(
    useCallback(
      () => productQuestions(status).then((response) => response.data),
      [status],
    ),
    emptyRemoteData,
    "دریافت پرسش‌ها انجام نشد.",
    0,
  );
  const message = actionMessage || requestError;
  async function change(id: string, next: string) {
    await updateProductQuestion(id, next);
    setMessage("وضعیت پرسش تغییر کرد.");
    load();
  }
  async function answer(id: string) {
    const body = answers[id]?.trim();
    if (!body) return;
    await answerProductQuestion(id, body);
    setAnswers((v) => ({ ...v, [id]: "" }));
    setMessage("پاسخ رسمی ثبت شد.");
    load();
  }
  return (
    <div className="page">
      <div className="pageHead">
        <div>
          <small>پرسش‌های محصولات</small>
          <h1>پرسش و پاسخ کالاها</h1>
          <p></p>
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">همه وضعیت‌ها</option>
          <option value="pending">در انتظار</option>
          <option value="approved">پذیرفته‌شده</option>
          <option value="rejected">ردشده</option>
          <option value="spam">هرزنامه</option>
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
      {loading ? (
        <div className="editorPageSkeleton">
          <i />
          <i />
          <i />
        </div>
      ) : (
        <div className="questionAdminList">
          {rows.map((row) => (
            <article key={row.id}>
              <header>
                <div>
                  <b>{row.product?.name || "محصول حذف‌شده"}</b>
                  <small>
                    {row.author_name} ·{" "}
                    {row.created_at
                      ? new Date(row.created_at).toLocaleDateString("fa-IR")
                      : ""}
                  </small>
                </div>
                <span className={`status ${row.status}`}>{row.status}</span>
              </header>
              <p>{row.body}</p>
              {row.answers?.map((a) => (
                <div className="officialAnswer" key={a.id}>
                  <b>{a.author_name}</b>
                  <span>{a.body}</span>
                </div>
              ))}
              <div className="inlineAnswer">
                <textarea
                  rows={3}
                  value={answers[row.id] || ""}
                  onChange={(e) =>
                    setAnswers((v) => ({ ...v, [row.id]: e.target.value }))
                  }
                  placeholder="پاسخ رسمی برتر دیجیتال…"
                />
                <button
                  type="button"
                  className="primary"
                  onClick={() => void answer(row.id)}
                >
                  ثبت پاسخ
                </button>
              </div>
              <footer>
                <button
                  type="button"
                  onClick={() => void change(row.id, "approved")}
                >
                  پذیرش
                </button>
                <button
                  type="button"
                  onClick={() => void change(row.id, "rejected")}
                >
                  رد
                </button>
                <button
                  type="button"
                  onClick={() => void change(row.id, "spam")}
                >
                  هرزنامه
                </button>
              </footer>
            </article>
          ))}
          {!rows.length ? (
            <div className="emptyState">پرسشی برای نمایش وجود ندارد.</div>
          ) : null}
        </div>
      )}
    </div>
  );
}
