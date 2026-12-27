"use client";

import { FormEvent, useEffect, useState } from "react";
import { BlogComment, blogComments, submitBlogComment } from "@/lib/api";
import { faDate } from "@/lib/format";

function CommentItem({ comment }: { comment: BlogComment }) {
  return (
    <article className="blogComment">
      <header>
        <b>{comment.author_name}</b>
        {comment.created_at ? <time>{faDate(comment.created_at)}</time> : null}
      </header>
      <p>{comment.body}</p>
      {comment.replies?.length ? <div className="commentReplies">{comment.replies.map((reply) => <CommentItem key={reply.id} comment={reply} />)}</div> : null}
    </article>
  );
}

export function CommentSection({ contentId }: { contentId: string }) {
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ author_name: "", author_email: "", body: "" });

  useEffect(() => {
    blogComments(contentId)
      .then((response) => setComments(response.data))
      .catch(() => setComments([]))
      .finally(() => setLoading(false));
  }, [contentId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    try {
      const response = await submitBlogComment(contentId, form);
      setMessage(response.message);
      setForm({ author_name: "", author_email: "", body: "" });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ارسال دیدگاه انجام نشد.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="commentsSection">
      <div className="sectionHead"><div><small>گفت‌وگو</small><h2>دیدگاه خوانندگان</h2></div></div>
      {loading ? <p>در حال دریافت دیدگاه‌ها…</p> : comments.length ? comments.map((comment) => <CommentItem key={comment.id} comment={comment} />) : <div className="emptyState"><p>هنوز دیدگاهی منتشر نشده است.</p></div>}
      <form className="commentForm" onSubmit={submit}>
        <h3>دیدگاه خود را بنویسید</h3>
        <div className="formGrid">
          <label>نام<input required maxLength={150} value={form.author_name} onChange={(event) => setForm({ ...form, author_name: event.target.value })} /></label>
          <label>ایمیل<input required type="email" value={form.author_email} onChange={(event) => setForm({ ...form, author_email: event.target.value })} /></label>
        </div>
        <label>متن دیدگاه<textarea required minLength={3} maxLength={10000} rows={5} value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} /></label>
        <button className="primary" disabled={submitting} type="submit">{submitting ? "در حال ارسال…" : "ارسال برای بررسی"}</button>
        {message ? <p className="formNotice" role="status">{message}</p> : null}
      </form>
    </section>
  );
}
