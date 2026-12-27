"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import {
  deleteMedia,
  mediaLibrary,
  MediaRow,
  updateMedia,
  uploadMedia,
} from "@/lib/api";
import { Icon } from "@/components/Icon";

interface Props {
  multiple?: boolean;
  selectedUrls?: string[];
  onUse?: (items: MediaRow[]) => void;
  compact?: boolean;
}

const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024)).toLocaleString("fa-IR")} کیلوبایت`
    : `${(bytes / 1024 / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} مگابایت`;

export function MediaLibraryInline({
  multiple = false,
  selectedUrls = [],
  onUse,
  compact = false,
}: Props) {
  const [items, setItems] = useState<MediaRow[]>([]);
  const selectedUrlKey = selectedUrls.join("\u0001");
  const [selection, setSelection] = useState<{
    key: string;
    ids: string[];
  } | null>(null);
  const selected =
    selection?.key === selectedUrlKey
      ? selection.ids
      : items
          .filter((item) => selectedUrls.includes(item.url))
          .map((item) => item.id);
  const setSelected = (value: React.SetStateAction<string[]>) =>
    setSelection({
      key: selectedUrlKey,
      ids: typeof value === "function" ? value(selected) : value,
    });
  const [active, setActive] = useState<MediaRow | null>(null);
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    mediaLibrary(1)
      .then((response) => {
        if (active) setItems(response.data || []);
      })
      .catch((error: unknown) => {
        if (active)
          setMessage(
            error instanceof Error
              ? error.message
              : "کتابخانه رسانه دریافت نشد.",
          );
      });
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(
    () =>
      items.filter((item) => {
        const needle = query.trim().toLowerCase();
        return (
          !needle ||
          item.file_name.toLowerCase().includes(needle) ||
          (item.title || "").toLowerCase().includes(needle) ||
          (item.alt_text || "").toLowerCase().includes(needle)
        );
      }),
    [items, query],
  );

  const toggle = (row: MediaRow) => {
    setActive(row);
    setSelected((current) =>
      multiple
        ? current.includes(row.id)
          ? current.filter((id) => id !== row.id)
          : [...current, row.id]
        : [row.id],
    );
  };

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded: MediaRow[] = [];
      for (const file of files) {
        uploaded.push(
          await uploadMedia(file, {
            title: file.name.replace(/\.[^.]+$/, ""),
            alt_text: file.name.replace(/[-_]/g, " ").replace(/\.[^.]+$/, ""),
          }),
        );
      }
      setItems((current) => [...uploaded.reverse(), ...current]);
      setActive(uploaded[0] || null);
      setSelected(uploaded.map((item) => item.id));
      setMessage(
        `${uploaded.length.toLocaleString("fa-IR")} فایل بارگذاری شد.`,
      );
      event.target.value = "";
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "بارگذاری فایل انجام نشد.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function saveMetadata() {
    if (!active) return;
    setSaving(true);
    try {
      const updated = await updateMedia(active.id, {
        title: active.title,
        alt_text: active.alt_text,
        caption: active.caption,
        description: active.description,
        credit: active.credit,
        license: active.license,
      });
      setActive(updated);
      setItems((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setMessage("اطلاعات رسانه ذخیره شد.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "ذخیره اطلاعات رسانه انجام نشد.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!active || !confirm(`فایل «${active.file_name}» حذف شود؟`)) return;
    await deleteMedia(active.id);
    setItems((current) => current.filter((item) => item.id !== active.id));
    setSelected((current) => current.filter((id) => id !== active.id));
    setActive(null);
  }

  const chosen = items.filter((item) => selected.includes(item.id));

  return (
    <section className={`inlineMediaLibrary ${compact ? "compact" : ""}`}>
      <header className="mediaLibraryHeader">
        <div>
          <small>رسانه</small>
          <h3>کتابخانه رسانه</h3>
          <p>
            تصویر را انتخاب کنید؛ عنوان، Alt، کپشن و اعتبار منبع همان‌جا قابل
            ویرایش است.
          </p>
        </div>
        <div className="mediaActions">
          <label className="secondary uploadButton">
            {uploading ? "در حال آپلود…" : "بارگذاری فایل"}
            <input
              type="file"
              multiple
              accept="image/*,application/pdf,video/mp4"
              onChange={upload}
              disabled={uploading}
            />
          </label>
          {onUse ? (
            <button
              className="primary"
              type="button"
              disabled={!chosen.length}
              onClick={() => onUse(chosen)}
            >
              استفاده از{" "}
              {chosen.length ? chosen.length.toLocaleString("fa-IR") : "رسانه"}
            </button>
          ) : null}
        </div>
      </header>
      <div className="mediaWorkspace">
        <div className="mediaBrowse">
          <div className="mediaSearch">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جستجو بر اساس نام، عنوان یا Alt…"
            />
            <span>{visible.length.toLocaleString("fa-IR")} فایل</span>
          </div>
          <div className="mediaGrid enterpriseMediaGrid">
            {visible.map((row) => (
              <button
                type="button"
                key={row.id}
                className={selected.includes(row.id) ? "selected" : ""}
                onClick={() => toggle(row)}
              >
                {row.mime_type.startsWith("image/") ? (
                  <img
                    loading="lazy"
                    decoding="async"
                    src={row.url}
                    alt={row.alt_text || row.title || row.file_name}
                  />
                ) : (
                  <span className="mediaFileIcon">
                    {row.mime_type.includes("pdf") ? "PDF" : "فایل"}
                  </span>
                )}
                <span>{row.title || row.file_name}</span>
                <small>
                  {row.width
                    ? `${row.width}×${row.height}`
                    : fileSize(row.size)}
                </small>
                <i>
                  <Icon name="check" />
                </i>
              </button>
            ))}
            {!visible.length ? (
              <div className="emptyState">فایلی مطابق جستجو پیدا نشد.</div>
            ) : null}
          </div>
        </div>
        <aside className="mediaInspector">
          {active ? (
            <>
              {active.mime_type.startsWith("image/") ? (
                <img
                  loading="lazy"
                  decoding="async"
                  className="mediaInspectorPreview"
                  src={active.url}
                  alt={active.alt_text || ""}
                />
              ) : null}
              <div className="mediaFileMeta">
                <b>{active.file_name}</b>
                <small>
                  {fileSize(active.size)}
                  {active.width ? ` · ${active.width}×${active.height}` : ""}
                </small>
              </div>
              <label>
                عنوان
                <input
                  value={active.title || ""}
                  onChange={(event) =>
                    setActive({ ...active, title: event.target.value })
                  }
                />
              </label>
              <label>
                متن جایگزین
                <input
                  value={active.alt_text || ""}
                  onChange={(event) =>
                    setActive({ ...active, alt_text: event.target.value })
                  }
                  placeholder="توضیح دقیق تصویر"
                />
              </label>
              <label>
                کپشن
                <textarea
                  rows={3}
                  value={active.caption || ""}
                  onChange={(event) =>
                    setActive({ ...active, caption: event.target.value })
                  }
                />
              </label>
              <label>
                توضیحات کامل
                <textarea
                  rows={4}
                  value={active.description || ""}
                  onChange={(event) =>
                    setActive({ ...active, description: event.target.value })
                  }
                />
              </label>
              <div className="formGrid">
                <label>
                  اعتبار/عکاس
                  <input
                    value={active.credit || ""}
                    onChange={(event) =>
                      setActive({ ...active, credit: event.target.value })
                    }
                  />
                </label>
                <label>
                  مجوز
                  <input
                    value={active.license || ""}
                    onChange={(event) =>
                      setActive({ ...active, license: event.target.value })
                    }
                  />
                </label>
              </div>
              <label>
                آدرس فایل
                <input
                  dir="ltr"
                  readOnly
                  value={active.url}
                  onFocus={(event) => event.currentTarget.select()}
                />
              </label>
              <div className="inspectorActions">
                <button
                  type="button"
                  className="primary"
                  onClick={saveMetadata}
                  disabled={saving}
                >
                  {saving ? "در حال ذخیره…" : "ذخیره متادیتا"}
                </button>
                <button
                  type="button"
                  className="secondary dangerAction"
                  onClick={remove}
                >
                  حذف فایل
                </button>
              </div>
            </>
          ) : (
            <div className="emptyInspector">
              <b>یک فایل انتخاب کنید</b>
              <p>
                اطلاعات کامل رسانه بدون بازشدن مودال در این قسمت نمایش داده
                می‌شود.
              </p>
            </div>
          )}
        </aside>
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
    </section>
  );
}
