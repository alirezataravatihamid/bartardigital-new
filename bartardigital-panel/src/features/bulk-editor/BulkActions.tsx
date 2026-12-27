"use client";

import { useState } from "react";
import type { CatalogOptions } from "@/lib/api";
import { choices, operationFields, type Column } from "./model";

export interface BulkOperation {
  field: string;
  operation: string;
  value: string;
  round: number;
  find?: string;
}
export function BulkActions({
  count,
  options,
  onApply,
  disabled,
}: {
  count: number;
  options: CatalogOptions;
  onApply: (operation: BulkOperation) => void;
  disabled: boolean;
}) {
  const [field, setField] = useState("price"),
    [operation, setOperation] = useState("set"),
    [value, setValue] = useState(""),
    [find, setFind] = useState(""),
    [round, setRound] = useState(1);
  const column = operationFields.find((c) => c.key === field) as Column;
  const selections =
    column.kind === "category"
      ? options.categories.map((x) => [x.id, x.name])
      : column.kind === "brand"
        ? options.brands.map((x) => [x.id, x.name])
        : column.kind === "boolean"
          ? [
              ["true", "روشن"],
              ["false", "خاموش"],
            ]
          : choices[column.kind];
  return (
    <section
      className="bulkOperationBar"
      aria-label="عملیات روی محصولات انتخاب‌شده"
    >
      <strong>{count.toLocaleString("fa-IR")} محصول انتخاب‌شده</strong>
      <label>
        فیلد
        <select
          aria-label="فیلد ویرایش گروهی"
          value={field}
          onChange={(e) => {
            setField(e.target.value);
            setValue("");
            setFind("");
            setOperation("set");
          }}
        >
          {operationFields.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        عملیات
        <select
          aria-label="نوع عملیات گروهی"
          value={operation}
          onChange={(e) => setOperation(e.target.value)}
        >
          <option value="set">جایگزینی مقدار</option>
          {column.kind === "number" ? (
            <>
              <option value="add">افزایش مبلغ / تعداد</option>
              <option value="subtract">کاهش مبلغ / تعداد</option>
              <option value="increase_percent">افزایش درصدی</option>
              <option value="decrease_percent">کاهش درصدی</option>
            </>
          ) : null}
          {column.kind === "text" ? (
            <>
              <option value="prepend">افزودن به ابتدا</option>
              <option value="append">افزودن به انتها</option>
              <option value="replace">یافتن و جایگزینی متن</option>
            </>
          ) : null}
          {column.nullable ? (
            <option value="clear">پاک کردن مقدار</option>
          ) : null}
        </select>
      </label>
      {operation === "replace" ? (
        <label>
          متن مورد جستجو
          <input value={find} onChange={(event) => setFind(event.target.value)} />
        </label>
      ) : null}
      {operation !== "clear" ? (
        <label>
          {operation === "replace" ? "متن جایگزین" : "مقدار"}
          {selections ? (
            <select value={value} onChange={(e) => setValue(e.target.value)}>
              <option value="">انتخاب کنید</option>
              {selections.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          ) : (
            <input
              value={value}
              type={column.kind === "date" ? "datetime-local" : "text"}
              inputMode={column.kind === "number" ? "decimal" : undefined}
              onChange={(e) => setValue(e.target.value)}
              aria-label="مقدار عملیات گروهی"
            />
          )}
        </label>
      ) : null}
      {column.group === "pricing" && column.kind === "number" ? (
        <label>
          گرد کردن
          <select
            value={round}
            onChange={(e) => setRound(Number(e.target.value))}
          >
            {[1, 100, 1000, 10000].map((n) => (
              <option value={n} key={n}>
                {n === 1
                  ? "بدون گرد کردن"
                  : `${n.toLocaleString("fa-IR")} تومان`}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <button
        type="button"
        className="primary"
        disabled={disabled || !count || (operation === "replace" ? !find : operation !== "clear" && !value)}
        onClick={() => onApply({ field, operation, value, round, find })}
      >
        افزودن به پیش‌نویس
      </button>
    </section>
  );
}
