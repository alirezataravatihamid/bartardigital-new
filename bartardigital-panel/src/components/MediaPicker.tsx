"use client";

import { useEffect, useState } from "react";
import { mediaLibrary, MediaRow, uploadMedia } from "@/lib/api";
import { Icon } from "@/components/Icon";

export function MediaPicker({
  open,
  multiple = false,
  onClose,
  onSelect,
}: {
  open: boolean;
  multiple?: boolean;
  onClose: () => void;
  onSelect: (items: MediaRow[]) => void;
}) {
  const [items, setItems] = useState<MediaRow[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = () =>
    mediaLibrary(1)
      .then((result) => setItems(result.data || []))
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error ? reason.message : "دریافت رسانه انجام نشد.",
        ),
      );
  useEffect(() => {
    if (open) void load();
  }, [open]);
  if (!open) return null;
  const toggle = (id: string) =>
    setSelected((current) =>
      multiple
        ? current.includes(id)
          ? current.filter((x) => x !== id)
          : [...current, id]
        : [id],
    );
  return (
    <div className="inlineEditorHost">
      <div className="editorSection inlineMediaPicker">
        <header>
          <div>
            <small>کتابخانه رسانه</small>
            <h2>کتابخانه رسانه</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="بستن">
            <Icon name="close" />
          </button>
        </header>
        <div className="mediaLibraryTabs">
          <b>کتابخانه</b>
          <label className="uploadMediaButton">
            بارگذاری فایل
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={async (e) => {
                if (!e.target.files?.length) return;
                setBusy(true);
                try {
                  for (const file of Array.from(e.target.files) as File[])
                    await uploadMedia(file);
                  await load();
                } catch (reason) {
                  setError(
                    reason instanceof Error
                      ? reason.message
                      : "بارگذاری انجام نشد.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
        </div>
        {error ? <p className="formError">{error}</p> : null}
        <div className="mediaGrid">
          {items.map((item) => (
            <button
              type="button"
              key={item.id}
              className={selected.includes(item.id) ? "selected" : ""}
              onClick={() => toggle(item.id)}
            >
              <img
                loading="lazy"
                decoding="async"
                src={item.url}
                alt={item.alt_text || item.title || ""}
              />
              <span>{item.title || item.file_name}</span>
              <i>
                <Icon name="check" />
              </i>
            </button>
          ))}
        </div>
        {!items.length ? (
          <div className="mediaEmpty">
            هنوز فایلی در کتابخانه نیست. اولین تصویر را بارگذاری کنید.
          </div>
        ) : null}
        <footer>
          <span>
            {busy
              ? "در حال بارگذاری…"
              : `${selected.length.toLocaleString("fa-IR")} مورد انتخاب شده`}
          </span>
          <div>
            <button type="button" className="secondary" onClick={onClose}>
              انصراف
            </button>
            <button
              type="button"
              className="primary"
              disabled={!selected.length}
              onClick={() => {
                onSelect(items.filter((item) => selected.includes(item.id)));
                setSelected([]);
                onClose();
              }}
            >
              استفاده از رسانه
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
