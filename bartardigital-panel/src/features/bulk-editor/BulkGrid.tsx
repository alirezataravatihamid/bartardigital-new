"use client";

import Link from "next/link";
import type { ClipboardEvent } from "react";
import type { CatalogOptions, ProductRow, WarehouseRow } from "@/lib/api";
import {
  baseValue,
  choices,
  offersFor,
  readNumeric,
  targetFor,
  type Column,
  type Drafts,
  type Target,
} from "./model";

interface Props {
  rows: ProductRow[];
  drafts: Drafts;
  columns: Column[];
  options: CatalogOptions;
  warehouses: WarehouseRow[];
  targets: Record<string, Target>;
  selected: string[];
  errors: Record<string, string>;
  busy: boolean;
  onSelect: (id: string) => void;
  onSelectPage: () => void;
  onEdit: (row: ProductRow, key: string, value: unknown) => void;
  onTarget: (row: ProductRow, target: Target) => void;
  onReset: (id: string) => void;
  onPaste: (rowIndex: number, columnIndex: number, text: string) => void;
}

export function BulkGrid(props: Props) {
  const {
    rows,
    drafts,
    columns,
    options,
    warehouses,
    targets,
    selected,
    errors,
    busy,
  } = props;
  const selectedPage = rows.filter((row) => selected.includes(row.id)).length;
  function cell(
    row: ProductRow,
    column: Column,
    rowIndex: number,
    columnIndex: number,
  ) {
    const target = targetFor(row, targets, drafts);
    const value = Object.hasOwn(drafts[row.id]?.changes ?? {}, column.key)
      ? drafts[row.id].changes[column.key]
      : baseValue(row, column.key, target);
    const disabled = busy || (column.offer && !target.offerId);
    const label = `${column.label} · ${row.name}`;
    const update = (next: unknown) => props.onEdit(row, column.key, next);
    const paste = (event: ClipboardEvent) => {
      const text = event.clipboardData.getData("text/plain");
      if (text.includes("\t") || text.includes("\n")) {
        event.preventDefault();
        props.onPaste(rowIndex, columnIndex, text);
      }
    };
    if (column.kind === "boolean")
      return (
        <input
          aria-label={label}
          type="checkbox"
          disabled={disabled}
          checked={Boolean(value)}
          onChange={(e) => update(e.target.checked)}
        />
      );
    if (
      ["category", "brand", "status", "visibility", "offer_status"].includes(
        column.kind,
      )
    ) {
      const entries =
        column.kind === "category"
          ? options.categories.map((x) => [x.id, x.name])
          : column.kind === "brand"
            ? options.brands.map((x) => [x.id, x.name])
            : choices[column.kind];
      return (
        <select
          aria-label={label}
          value={String(value ?? "")}
          disabled={disabled}
          onChange={(e) => update(e.target.value || null)}
        >
          {column.nullable ? <option value="">بدون انتخاب</option> : null}
          {entries.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      );
    }
    if (column.kind === "date") {
      const local = value ? new Date(String(value)) : null;
      const formatted =
        local && !Number.isNaN(local.getTime())
          ? new Date(local.getTime() - local.getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16)
          : "";
      return (
        <input
          aria-label={label}
          type="datetime-local"
          value={formatted}
          disabled={disabled}
          onChange={(e) =>
            update(
              e.target.value ? new Date(e.target.value).toISOString() : null,
            )
          }
        />
      );
    }
    return (
      <input
        aria-label={label}
        dir={
          column.kind === "number" ||
          column.key === "sku" ||
          column.key === "pricing_reference"
            ? "ltr"
            : "auto"
        }
        inputMode={column.kind === "number" ? "numeric" : undefined}
        value={String(value ?? "")}
        disabled={disabled}
        onPaste={paste}
        onChange={(e) =>
          update(
            column.kind === "number"
              ? readNumeric(e.target.value, column.nullable)
              : e.target.value || (column.nullable ? null : ""),
          )
        }
      />
    );
  }
  return (
    <div
      className="bulkSheetScroll"
      tabIndex={0}
      aria-label="جدول ویرایش محصولات؛ برای دیدن ستون‌های بیشتر افقی پیمایش کنید"
    >
      <table className="bulkSheet" aria-busy={busy}>
        <thead>
          <tr>
            <th className="bulkCheck">
              <input
                type="checkbox"
                aria-label="انتخاب محصولات این صفحه"
                checked={rows.length > 0 && selectedPage === rows.length}
                ref={(el) => {
                  if (el)
                    el.indeterminate =
                      selectedPage > 0 && selectedPage < rows.length;
                }}
                onChange={props.onSelectPage}
              />
            </th>
            <th className="bulkIdentity">محصول و پیشنهاد فروش</th>
            {columns.map((column) => (
              <th key={column.key}>
                {column.label}
                {column.kind === "number" && column.group === "pricing" ? (
                  <small>تومان</small>
                ) : null}
              </th>
            ))}
            <th>تغییرات</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => {
            const target = targetFor(row, targets, drafts),
              offers = offersFor(row),
              offer = offers.find((o) => o.id === target.offerId);
            return (
              <tr
                key={row.id}
                className={`${drafts[row.id] ? "isDirty" : ""} ${errors[row.id] ? "hasError" : ""}`}
              >
                <td className="bulkCheck">
                  <input
                    type="checkbox"
                    aria-label={`انتخاب ${row.name}`}
                    checked={selected.includes(row.id)}
                    onChange={() => props.onSelect(row.id)}
                  />
                </td>
                <td className="bulkIdentity">
                  <div className="bulkIdentityTop">
                    {row.thumbnail_path ? (
                      <img
                        src={row.thumbnail_path}
                        width={42}
                        height={42}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <span className="bulkNoImage">کالا</span>
                    )}
                    <div>
                      <input
                        aria-label={`نام ${row.name}`}
                        dir="auto"
                        value={String(drafts[row.id]?.changes.name ?? row.name)}
                        disabled={busy}
                        onChange={(e) =>
                          props.onEdit(row, "name", e.target.value)
                        }
                      />
                      <div className="bulkIdentityLinks">
                        <Link href={`/products/${row.id}/edit`}>ویرایش کامل</Link>
                        <Link href={`/products/new?copy=${encodeURIComponent(row.id)}`}>کپی محصول</Link>
                      </div>
                    </div>
                  </div>
                  <select
                    aria-label={`انتخاب تنوع و فروشنده ${row.name}`}
                    value={target.offerId}
                    disabled={busy || !offers.length}
                    onChange={(e) =>
                      props.onTarget(row, {
                        offerId: e.target.value,
                        warehouseId: "",
                      })
                    }
                  >
                    {!offers.length ? (
                      <option value="">پیشنهاد فروش ندارد</option>
                    ) : (
                      offers.map((item) => (
                        <option value={item.id} key={item.id}>
                          {item.variantName} · {item.seller?.name ?? "فروشنده"}
                        </option>
                      ))
                    )}
                  </select>
                  {columns.some((c) => c.group === "inventory") ? (
                    <select
                      aria-label={`انبار ${row.name}`}
                      value={target.warehouseId}
                      disabled={busy || !offer}
                      onChange={(e) =>
                        props.onTarget(row, {
                          ...target,
                          warehouseId: e.target.value,
                        })
                      }
                    >
                      <option value="">مجموع همه انبارها</option>
                      {warehouses
                        .filter(
                          (w) =>
                            w.is_active && w.seller_id === offer?.seller?.id,
                        )
                        .map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                    </select>
                  ) : null}
                  {errors[row.id] ? (
                    <p className="bulkRowError" role="alert">
                      {errors[row.id]}
                    </p>
                  ) : null}
                </td>
                {columns.map((column, columnIndex) => (
                  <td
                    key={column.key}
                    className={
                      Object.hasOwn(drafts[row.id]?.changes ?? {}, column.key)
                        ? "dirtyCell"
                        : ""
                    }
                  >
                    {cell(row, column, rowIndex, columnIndex)}
                  </td>
                ))}
                <td>
                  {drafts[row.id] ? (
                    <button
                      type="button"
                      className="bulkResetRow"
                      disabled={busy}
                      onClick={() => props.onReset(row.id)}
                    >
                      لغو ردیف
                    </button>
                  ) : (
                    <span className="bulkSaved">ذخیره‌شده</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length ? (
        <div className="bulkEmpty">
          <strong>{busy ? "در حال دریافت محصولات…" : "محصولی پیدا نشد"}</strong>
          <span>
            {busy ? "" : "فیلترها را تغییر دهید یا محصول جدید بسازید."}
          </span>
        </div>
      ) : null}
    </div>
  );
}
