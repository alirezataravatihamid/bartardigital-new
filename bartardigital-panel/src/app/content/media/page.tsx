"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import {
  deleteMedia,
  MediaRow,
  mediaLibrary,
  updateMedia,
  uploadMedia,
} from "@/lib/api";
import { Icon } from "@/components/Icon";

const size = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024)).toLocaleString("fa-IR")} KB`
    : `${(bytes / 1024 / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} MB`;

export default function MediaPage() {
  const [rows, setRows] = useState<MediaRow[]>([]);
  const [selected, setSelected] = useState<MediaRow | null>(null);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let active = true;
    mediaLibrary()
      .then((response) => {
        if (active) setRows(response.data);
      })
      .catch((error: unknown) => {
        if (active)
          setToast(
            error instanceof Error
              ? error.message
              : "کتابخانه رسانه دریافت نشد.",
          );
      });
    return () => {
      active = false;
    };
  }, []);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded: MediaRow[] = [];
      for (const file of files)
        uploaded.push(
          await uploadMedia(file, {
            alt_text: file.name.replace(/\.[^.]+$/, ""),
          }),
        );
      setRows((current) => [...uploaded.reverse(), ...current]);
      setToast(`${files.length.toLocaleString("fa-IR")} فایل آپلود شد.`);
      event.target.value = "";
    } catch (error) {
      setToast(error instanceof Error ? error.message : "آپلود انجام نشد.");
    } finally {
      setUploading(false);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    try {
      const updated = await updateMedia(selected.id, {
        title: selected.title,
        alt_text: selected.alt_text,
        caption: selected.caption,
      });
      setRows((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelected(updated);
      setToast("اطلاعات رسانه ذخیره شد.");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "ذخیره انجام نشد.");
    }
  }

  async function remove(row: MediaRow) {
    if (!confirm(`فایل «${row.file_name}» حذف شود؟`)) return;
    try {
      await deleteMedia(row.id);
      setRows((current) => current.filter((item) => item.id !== row.id));
      if (selected?.id === row.id) setSelected(null);
      setToast("رسانه حذف شد.");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "حذف انجام نشد.");
    }
  }

  return (
    <div className="page wide">
      <div className="pageHead">
        <div>
          <small>کتابخانه رسانه</small>
          <h1>کتابخانه رسانه</h1>
          <p>آپلود تصویر، WebP، AVIF، PDF و ویدیو تا حجم ۲۰ مگابایت.</p>
        </div>
        <label
          className={`primary uploadButton ${uploading ? "disabled" : ""}`}
        >
          {uploading ? "در حال آپلود…" : "افزودن رسانه"}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf,video/mp4"
            onChange={choose}
            disabled={uploading}
          />
        </label>
      </div>
      <section className="mediaGrid">
        {rows.map((row) => (
          <article
            className="mediaCard"
            key={row.id}
            onClick={() => setSelected(row)}
          >
            {row.mime_type.startsWith("image/") ? (
              <img
                loading="lazy"
                decoding="async"
                src={row.url}
                alt={row.alt_text || row.title || row.file_name}
              />
            ) : (
              <div className="mediaFileIcon">
                {row.mime_type.includes("pdf") ? "PDF" : "فایل"}
              </div>
            )}
            <div>
              <b>{row.title || row.file_name}</b>
              <small>
                {size(row.size)}
                {row.width ? ` · ${row.width}×${row.height}` : ""}
              </small>
            </div>
            <button
              type="button"
              className="rowAction dangerAction"
              onClick={(event) => {
                event.stopPropagation();
                void remove(row);
              }}
            >
              حذف
            </button>
          </article>
        ))}
        {!rows.length ? (
          <div className="emptyState">هنوز فایلی آپلود نشده است.</div>
        ) : null}
      </section>
      {selected ? (
        <div className="inlineEditorHost">
          <form className="editorSection inlineCrudForm" onSubmit={save}>
            <div className="sectionTitleRow">
              <h3>ویرایش اطلاعات رسانه</h3>
              <button
                type="button"
                className="iconButton"
                onClick={() => setSelected(null)}
                aria-label="بستن"
              >
                <Icon name="close" />
              </button>
            </div>
            {selected.mime_type.startsWith("image/") ? (
              <img
                loading="lazy"
                decoding="async"
                className="mediaPreview"
                src={selected.url}
                alt={selected.alt_text || ""}
              />
            ) : null}
            <label>
              عنوان
              <input
                value={selected.title || ""}
                onChange={(event) =>
                  setSelected({ ...selected, title: event.target.value })
                }
              />
            </label>
            <label>
              متن جایگزین تصویر
              <input
                value={selected.alt_text || ""}
                onChange={(event) =>
                  setSelected({ ...selected, alt_text: event.target.value })
                }
              />
            </label>
            <label>
              توضیح کوتاه
              <textarea
                rows={4}
                value={selected.caption || ""}
                onChange={(event) =>
                  setSelected({ ...selected, caption: event.target.value })
                }
              />
            </label>
            <label>
              آدرس فایل
              <input
                dir="ltr"
                readOnly
                value={selected.url}
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>
            <button className="primary" type="submit">
              ذخیره تغییرات
            </button>
          </form>
        </div>
      ) : null}
      {toast ? (
        <button type="button" className="toast" onClick={() => setToast("")}>
          {toast}
        </button>
      ) : null}
    </div>
  );
}
