"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { MediaLibraryInline } from "@/components/MediaLibraryInline";
import { Icon } from "@/components/Icon";

type Author = {
  id: string;
  name: string;
  email: string;
  mobile?: string | null;
  avatar_path?: string | null;
  editorial_title?: string | null;
  editorial_bio?: string | null;
  contents_count: number;
  last_content_at?: string | null;
};

export default function EditorialAuthorsPage() {
  const [rows, setRows] = useState<Author[]>([]);
  const [editing, setEditing] = useState<Author | null>(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [title, setTitle] = useState("");
  const [bio, setBio] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () =>
    api<{ data: Author[] }>("/admin/editorial/authors")
      .then((r) => setRows(r.data))
      .catch((e: unknown) =>
        setMessage(
          e instanceof Error ? e.message : "دریافت نویسنده‌ها انجام نشد.",
        ),
      );
  useEffect(() => {
    void load();
  }, []);
  function edit(row: Author) {
    setEditing(row);
    setName(row.name);
    setAvatar(row.avatar_path || "");
    setTitle(row.editorial_title || "");
    setBio(row.editorial_bio || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function save() {
    if (!editing) return;
    setBusy(true);
    try {
      const r = await api<{ message: string; data: Author }>(
        `/admin/editorial/authors/${editing.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            name,
            avatar_path: avatar || null,
            editorial_title: title || null,
            editorial_bio: bio || null,
          }),
        },
      );
      setRows((v) =>
        v.map((x) => (x.id === editing.id ? { ...x, ...r.data } : x)),
      );
      setEditing(null);
      setMessage(r.message);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "ذخیره پروفایل انجام نشد.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page wide editorialAuthorsPage">
      <div className="pageHead">
        <div>
          <small>نویسندگان</small>
          <h1>پروفایل نویسندگان</h1>
          <p>
            نام و تصویر نویسنده مستقیما در مقاله و داده ساختاریافته Article
            نمایش داده می‌شود.
          </p>
        </div>
      </div>
      {editing ? (
        <section className="editorSection authorProfileEditor">
          <header>
            <div className="authorProfilePreview">
              {avatar ? (
                <img loading="lazy" decoding="async" src={avatar} alt={name} />
              ) : (
                <span>{name.slice(0, 2) || "بر"}</span>
              )}
              <div>
                <small>پروفایل نویسنده</small>
                <h2>{name}</h2>
                <p>{editing.email}</p>
              </div>
            </div>
            <button
              className="iconButton"
              type="button"
              onClick={() => setEditing(null)}
              aria-label="بستن"
            >
              <Icon name="close" />
            </button>
          </header>
          <div className="authorEditorialFields">
            <label>
              نام نمایشی نویسنده
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="نام و نام خانوادگی"
              />
            </label>
            <label>
              سمت یا تخصص
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="دبیر فناوری و بررسی محصول"
              />
            </label>
            <label className="full">
              بیو نویسنده
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
                placeholder="تجربه و حوزه تخصص نویسنده"
              />
            </label>
          </div>
          <MediaLibraryInline
            compact
            selectedUrls={avatar ? [avatar] : []}
            onUse={(items) => setAvatar(items[0]?.url || "")}
          />
          <div className="editorStickyActions">
            <button
              className="secondary"
              type="button"
              onClick={() => setEditing(null)}
            >
              انصراف
            </button>
            <button
              className="primary"
              type="button"
              disabled={busy || !name.trim()}
              onClick={() => void save()}
            >
              {busy ? "در حال ذخیره…" : "ذخیره پروفایل نویسنده"}
            </button>
          </div>
        </section>
      ) : null}
      <section className="table tableScroll">
        <div className="tr authorProfileTr th">
          <span>نویسنده</span>
          <span>ایمیل</span>
          <span>مطالب</span>
          <span>آخرین فعالیت</span>
          <span>عملیات</span>
        </div>
        {rows.map((row) => (
          <div className="tr authorProfileTr" key={row.id}>
            <span className="authorPanelIdentity">
              {row.avatar_path ? (
                <img
                  loading="lazy"
                  decoding="async"
                  src={row.avatar_path}
                  alt={row.name}
                />
              ) : (
                <i>{row.name.slice(0, 2)}</i>
              )}
              <span>
                <b>{row.name}</b>
                <small>{row.mobile || "نویسنده تحریریه"}</small>
              </span>
            </span>
            <span>{row.email}</span>
            <span>{row.contents_count.toLocaleString("fa-IR")}</span>
            <span>
              {row.last_content_at
                ? new Date(row.last_content_at).toLocaleDateString("fa-IR")
                : "—"}
            </span>
            <span>
              <button
                type="button"
                className="rowAction"
                onClick={() => edit(row)}
              >
                ویرایش پروفایل
              </button>
            </span>
          </div>
        ))}
        {!rows.length ? (
          <div className="emptyState">
            هنوز نویسنده‌ای با محتوای ثبت‌شده وجود ندارد.
          </div>
        ) : null}
      </section>
      {message ? (
        <button type="button" className="toast" onClick={() => setMessage("")}>
          {message}
        </button>
      ) : null}
    </div>
  );
}
