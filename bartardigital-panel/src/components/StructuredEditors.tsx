"use client";

import { useEffect, useMemo, useState } from "react";
import { adminProducts, type ProductRow } from "@/lib/api";
import { Icon } from "@/components/Icon";

const lines = (value: string) =>
  value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

export function StringListEditor({
  value,
  onChange,
  title,
  placeholder = "مقدار جدید",
}: {
  value: string;
  onChange: (value: string) => void;
  title: string;
  placeholder?: string;
}) {
  const rows = lines(value);
  const update = (index: number, next: string) =>
    onChange(
      rows
        .map((row, current) => (current === index ? next : row))
        .filter(Boolean)
        .join("\n"),
    );
  const remove = (index: number) =>
    onChange(rows.filter((_, current) => current !== index).join("\n"));
  const add = () => onChange([...rows, "مقدار جدید"].join("\n"));
  return (
    <section className="structuredEditor">
      <header>
        <div>
          <b>{title}</b>
          <small>{rows.length.toLocaleString("fa-IR")} ردیف</small>
        </div>
        <button type="button" className="secondary" onClick={add}>
          افزودن
        </button>
      </header>
      <div className="structuredRows">
        {rows.map((row, index) => (
          <article key={index}>
            <span>{(index + 1).toLocaleString("fa-IR")}</span>
            <input
              value={row === "مقدار جدید" ? "" : row}
              autoFocus={row === "مقدار جدید"}
              placeholder={placeholder}
              onChange={(event) => update(index, event.target.value)}
            />
            <button
              type="button"
              className="dangerAction"
              onClick={() => remove(index)}
            >
              حذف
            </button>
          </article>
        ))}
        {!rows.length ? (
          <div className="structuredEmpty">هنوز ردیفی اضافه نشده است.</div>
        ) : null}
      </div>
    </section>
  );
}

function parsePairs(value: string) {
  return lines(value).map((line) => {
    const [left, ...rest] = line.split("|");
    return { left: left || "", right: rest.join("|") || "" };
  });
}

export function PairListEditor({
  value,
  onChange,
  title,
  leftLabel,
  rightLabel,
  rightMultiline = false,
}: {
  value: string;
  onChange: (value: string) => void;
  title: string;
  leftLabel: string;
  rightLabel: string;
  rightMultiline?: boolean;
}) {
  const rows = parsePairs(value);
  const commit = (next: typeof rows) =>
    onChange(next.map((row) => `${row.left}|${row.right}`).join("\n"));
  const update = (index: number, patch: Partial<(typeof rows)[number]>) =>
    commit(
      rows.map((row, current) =>
        current === index ? { ...row, ...patch } : row,
      ),
    );
  return (
    <section className="structuredEditor">
      <header>
        <div>
          <b>{title}</b>
          <small>{rows.length.toLocaleString("fa-IR")} ردیف</small>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => commit([...rows, { left: "", right: "" }])}
        >
          افزودن
        </button>
      </header>
      <div className="structuredRows pairRows">
        {rows.map((row, index) => (
          <article key={index}>
            <span>{(index + 1).toLocaleString("fa-IR")}</span>
            <label>
              {leftLabel}
              <input
                value={row.left}
                onChange={(event) =>
                  update(index, { left: event.target.value })
                }
              />
            </label>
            <label>
              {rightLabel}
              {rightMultiline ? (
                <textarea
                  rows={3}
                  value={row.right}
                  onChange={(event) =>
                    update(index, { right: event.target.value })
                  }
                />
              ) : (
                <input
                  value={row.right}
                  onChange={(event) =>
                    update(index, { right: event.target.value })
                  }
                />
              )}
            </label>
            <button
              type="button"
              className="dangerAction"
              onClick={() =>
                commit(rows.filter((_, current) => current !== index))
              }
            >
              حذف
            </button>
          </article>
        ))}
        {!rows.length ? (
          <div className="structuredEmpty">هنوز ردیفی اضافه نشده است.</div>
        ) : null}
      </div>
    </section>
  );
}

export function ProductRelationPicker({
  title,
  hint,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState<{
    query: string;
    rows: ProductRow[];
  }>({ query: "", rows: [] });
  const rows =
    searchResult.query === query.trim() && query.trim().length >= 2
      ? searchResult.rows
      : [];
  const [selectedRows, setSelectedRows] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(false);
  const selectionKey = value.join(",");
  useEffect(() => {
    if (!selectionKey) return;
    void adminProducts({ ids: selectionKey, per_page: 100 })
      .then((response) => setSelectedRows(response.data || []))
      .catch(() => undefined);
  }, [selectionKey]);
  useEffect(() => {
    if (query.trim().length < 2) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      adminProducts({ q: query.trim(), per_page: 8 })
        .then((response) => {
          if (active)
            setSearchResult({ query: query.trim(), rows: response.data || [] });
        })
        .catch(() => {
          if (active) setSearchResult({ query: query.trim(), rows: [] });
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);
  const selected = useMemo(() => new Set(value), [value]);
  const labels = useMemo(
    () => new Map(selectedRows.map((row) => [row.id, row.name])),
    [selectedRows],
  );
  const toggle = (id: string) =>
    onChange(
      selected.has(id) ? value.filter((item) => item !== id) : [...value, id],
    );
  return (
    <section className="relationPicker">
      <header>
        <div>
          <b>{title}</b>
          <small>{hint}</small>
        </div>
        <span>{value.length.toLocaleString("fa-IR")} انتخاب</span>
      </header>
      <div className="relationSearch">
        <input
          value={query}
          onChange={(event) => {
            setLoading(false);
            setQuery(event.target.value);
          }}
          placeholder="نام یا SKU محصول را جستجو کنید…"
        />
        {loading ? <i /> : null}
      </div>
      {value.length ? (
        <div className="relationChips">
          {value.map((id) => (
            <button
              type="button"
              key={id}
              onClick={() => toggle(id)}
              title="حذف از انتخاب"
            >
              {labels.get(id) || `${id.slice(0, 12)}…`} <Icon name="close" />
            </button>
          ))}
        </div>
      ) : null}
      {rows.length ? (
        <div className="relationResults">
          {rows.map((row) => (
            <button
              type="button"
              className={selected.has(row.id) ? "active" : ""}
              key={row.id}
              onClick={() => toggle(row.id)}
            >
              {row.thumbnail_path ? (
                <img
                  loading="lazy"
                  decoding="async"
                  src={row.thumbnail_path}
                  alt={row.name}
                />
              ) : (
                <span>BD</span>
              )}
              <div>
                <b>{row.name}</b>
                <small>{row.sku || row.category?.name || "محصول"}</small>
              </div>
              <i>{selected.has(row.id) ? <Icon name="check" /> : null}</i>
            </button>
          ))}
        </div>
      ) : query.length >= 2 && !loading ? (
        <div className="structuredEmpty">نتیجه‌ای پیدا نشد.</div>
      ) : null}
    </section>
  );
}
