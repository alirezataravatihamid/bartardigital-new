"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  createTaxonomyTerm,
  deleteTaxonomyTerm,
  TaxonomyRow,
  TaxonomyTermRow,
  taxonomies,
  updateTaxonomyTerm,
} from "@/lib/api";
import { Icon } from "@/components/Icon";

const empty = { name: "", slug: "", description: "", parent_id: "" };

export default function TaxonomiesPage() {
  const [rows, setRows] = useState<TaxonomyRow[]>([]);
  const [taxonomyId, setTaxonomyId] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState("");
  const current = useMemo(
    () => rows.find((item) => item.id === taxonomyId) || rows[0],
    [rows, taxonomyId],
  );

  const load = () =>
    taxonomies()
      .then(setRows)
      .catch((error: unknown) =>
        setToast(
          error instanceof Error
            ? error.message
            : "دریافت دسته‌ها و برچسب‌ها انجام نشد.",
        ),
      );
  useEffect(() => {
    void load();
  }, []);

  function start(term?: TaxonomyTermRow) {
    setEditing(term?.id || null);
    setForm(
      term
        ? {
            name: term.term.name,
            slug: term.term.slug,
            description: term.term.description || "",
            parent_id: term.parent_id || "",
          }
        : empty,
    );
    setOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!current) return;
    try {
      const input = { ...form, parent_id: form.parent_id || null };
      editing
        ? await updateTaxonomyTerm(editing, input)
        : await createTaxonomyTerm(current.id, input);
      await load();
      setOpen(false);
      setToast("عبارت ذخیره شد.");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "ذخیره انجام نشد.");
    }
  }

  async function remove(term: TaxonomyTermRow) {
    if (!confirm(`«${term.term.name}» حذف شود؟`)) return;
    try {
      await deleteTaxonomyTerm(term.id);
      await load();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "حذف انجام نشد.");
    }
  }

  return (
    <div className="page wide">
      <div className="pageHead">
        <div>
          <small>دسته و برچسب محتوا</small>
          <h1>دسته‌بندی و برچسب‌های بلاگ</h1>
          <p>ساختار سلسله‌مراتبی دسته‌ها و برچسب‌های مستقل برای نوشته‌ها.</p>
        </div>
        <button
          type="button"
          className="primary"
          onClick={() => start()}
          disabled={!current}
        >
          افزودن عبارت
        </button>
      </div>
      <div className="tabs">
        {rows.map((row) => (
          <button
            type="button"
            key={row.id}
            className={current?.id === row.id ? "active" : ""}
            onClick={() => setTaxonomyId(row.id)}
          >
            {row.name}
          </button>
        ))}
      </div>
      <section className="table tableScroll">
        <div className="tr taxonomyTr th">
          <span>نام</span>
          <span>نامک</span>
          <span>والد</span>
          <span>تعداد محتوا</span>
          <span>عملیات</span>
        </div>
        {current?.terms.map((term) => (
          <div className="tr taxonomyTr" key={term.id}>
            <span>
              <b>{term.term.name}</b>
              <small>{term.term.description || ""}</small>
            </span>
            <code>{term.term.slug}</code>
            <span>{term.parent?.term?.name || "—"}</span>
            <span>{(term.content_count || 0).toLocaleString("fa-IR")}</span>
            <span>
              <button
                type="button"
                className="rowAction"
                onClick={() => start(term)}
              >
                ویرایش
              </button>{" "}
              <button
                type="button"
                className="rowAction dangerAction"
                onClick={() => remove(term)}
              >
                حذف
              </button>
            </span>
          </div>
        ))}
        {!current?.terms.length ? (
          <div className="emptyState">
            هنوز عبارتی در این Taxonomy ثبت نشده است.
          </div>
        ) : null}
      </section>
      {open && current ? (
        <div className="inlineEditorHost">
          <form className="editorSection inlineCrudForm" onSubmit={save}>
            <div className="sectionTitleRow">
              <h3>
                {editing ? "ویرایش عبارت" : `عبارت جدید در ${current.name}`}
              </h3>
              <button
                type="button"
                className="iconButton"
                onClick={() => setOpen(false)}
                aria-label="بستن"
              >
                <Icon name="close" />
              </button>
            </div>
            <label>
              نام
              <input
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                required
              />
            </label>
            <label>
              نامک
              <input
                dir="ltr"
                value={form.slug}
                onChange={(event) =>
                  setForm({ ...form, slug: event.target.value })
                }
              />
            </label>
            {current.is_hierarchical ? (
              <label>
                والد
                <select
                  value={form.parent_id}
                  onChange={(event) =>
                    setForm({ ...form, parent_id: event.target.value })
                  }
                >
                  <option value="">بدون والد</option>
                  {current.terms
                    .filter((term) => term.id !== editing)
                    .map((term) => (
                      <option value={term.id} key={term.id}>
                        {term.term.name}
                      </option>
                    ))}
                </select>
              </label>
            ) : null}
            <label>
              توضیحات
              <textarea
                rows={4}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </label>
            <button className="primary" type="submit">
              ذخیره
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
