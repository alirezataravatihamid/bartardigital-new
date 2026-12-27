"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ApiValidationError,
  adminProducts,
  catalogOptions,
  warehouses,
  previewBulkUpdate,
  advancedBulkUpdate,
  bulkEditHistory,
  undoBulkEdit,
  dalgaProductPreview,
  type BulkBatch,
  type BulkPreview,
  type CatalogOptions,
  type ProductRow,
  type WarehouseRow,
} from "@/lib/api";
import { Icon } from "@/components/Icon";
import { PanelDialog } from "@/components/PanelDialog";
import { BulkGrid } from "./BulkGrid";
import { BulkActions, type BulkOperation } from "./BulkActions";
import {
  baseValue,
  changed,
  columns,
  operationFields,
  csvValue,
  defaultColumns,
  fa,
  labels,
  normalizeDigits,
  payload,
  printable,
  targetFor,
  type Drafts,
  type Target,
} from "./model";

interface Filter {
  q: string;
  status: string;
  category: string;
  brand: string;
  pricing: string;
  stock: string;
  sort: string;
}
interface SavedView {
  name: string;
  filters: Filter;
  columns: string[];
}
const initialFilters: Filter = {
  q: "",
  status: "",
  category: "",
  brand: "",
  pricing: "",
  stock: "",
  sort: "updated",
};
const messageOf = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "عملیات انجام نشد؛ دوباره تلاش کنید.";

function BulkSection({
  title,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <section className="bulkTaskSection panel" aria-labelledby="bulk-task-title">
      <header>
        <h2 id="bulk-task-title" tabIndex={-1} ref={heading}>{title}</h2>
        <button className="secondary" type="button" onClick={onClose} disabled={busy}>
          بازگشت به جدول
        </button>
      </header>
      {children}
    </section>
  );
}

export function BulkEditor() {
  const [filters, setFilters] = useState(initialFilters),
    [page, setPage] = useState(1),
    [perPage, setPerPage] = useState(25);
  const [rows, setRows] = useState<ProductRow[]>([]),
    [total, setTotal] = useState(0),
    [lastPage, setLastPage] = useState(1);
  const [options, setOptions] = useState<CatalogOptions>({
      categories: [],
      brands: [],
    }),
    [warehouseRows, setWarehouseRows] = useState<WarehouseRow[]>([]);
  const [drafts, setDrafts] = useState<Drafts>({}),
    [targets, setTargets] = useState<Record<string, Target>>({}),
    [selected, setSelected] = useState<Record<string, ProductRow>>({});
  const [visibleColumns, setVisibleColumns] = useState(defaultColumns),
    [views, setViews] = useState<SavedView[]>([]),
    [viewName, setViewName] = useState("");
  const [loading, setLoading] = useState(true),
    [working, setWorking] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({}),
    [preview, setPreview] = useState<BulkPreview | null>(null),
    [history, setHistory] = useState<BulkBatch[]>([]);
  const [dialog, setDialog] = useState<
      "columns" | "preview" | "history" | "dalga" | "discard" | null
    >(null),
    [onlyChanged, setOnlyChanged] = useState(false),
    [refreshKey, setRefreshKey] = useState(0);
  const [dalgaCategory, setDalgaCategory] = useState("mobile"),
    [dalgaResults, setDalgaResults] = useState<
      Array<{
        row: ProductRow;
        price: number;
        buy: number;
        source: string;
        error?: string;
      }>
    >([]);
  const past = useRef<Drafts[]>([]),
    future = useRef<Drafts[]>([]),
    draftRef = useRef(drafts),
    requestRef = useRef<{ signature: string; key: string } | null>(null),
    cancelDalga = useRef(false),
    previewButton = useRef<HTMLButtonElement>(null);
  const dirtyCount = Object.keys(drafts).length,
    selection = Object.values(selected),
    busy = loading || working;
  const displayed = onlyChanged
    ? Object.values(drafts).map((d) => d.row)
    : rows;
  const activeColumns = useMemo(
    () => columns.filter((c) => visibleColumns.includes(c.key)),
    [visibleColumns],
  );
  const commit = useCallback((next: Drafts) => {
    past.current = [...past.current.slice(-29), draftRef.current];
    future.current = [];
    draftRef.current = next;
    setDrafts(next);
    setPreview(null);
    setRowErrors({});
  }, []);
  const reload = () => setRefreshKey((v) => v + 1);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      adminProducts({ ...filters, page, per_page: perPage })
        .then((response) => {
          if (!active) return;
          setRows(response.data);
          setTotal(response.meta?.total ?? response.data.length);
          setLastPage(response.meta?.last_page ?? 1);
          setError("");
        })
        .catch((reason) => {
          if (active) setError(messageOf(reason));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [filters, page, perPage, refreshKey]);
  useEffect(() => {
    let active = true;
    Promise.allSettled([catalogOptions(), warehouses({ per_page: 100 })]).then(
      ([catalog, warehouse]) => {
        if (!active) return;
        if (catalog.status === "fulfilled") setOptions(catalog.value);
        else setError("دریافت دسته‌بندی و برند انجام نشد.");
        if (warehouse.status === "fulfilled")
          setWarehouseRows(warehouse.value.data);
      },
    );
    try {
      const saved = JSON.parse(
        localStorage.getItem("bd.bulk.views.v15") ?? "[]",
      );
      if (Array.isArray(saved))
        setViews(
          saved
            .filter(
              (v) =>
                v &&
                typeof v.name === "string" &&
                v.filters &&
                Array.isArray(v.columns),
            )
            .slice(0, 12),
        );
    } catch {
      setViews([]);
    }
    return () => {
      active = false;
      cancelDalga.current = true;
    };
  }, []);
  useEffect(() => {
    if (!dirtyCount) return;
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const navigation = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest(
        "a[href]",
      ) as HTMLAnchorElement | null;
      if (
        anchor &&
        anchor.target !== "_blank" &&
        anchor.origin === location.origin &&
        anchor.pathname !== location.pathname &&
        !window.confirm("تغییرات ذخیره نشده دارید. از این صفحه خارج شوید؟")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", navigation, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", navigation, true);
    };
  }, [dirtyCount]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!dialog) previewButton.current?.click();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [dialog]);
  function filter(key: keyof Filter, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
    setOnlyChanged(false);
  }
  function edit(row: ProductRow, key: string, value: unknown) {
    if (
      Object.keys(draftRef.current).length >= 200 &&
      !draftRef.current[row.id]
    ) {
      setError("ابتدا ۲۰۰ ردیف فعلی را ذخیره کنید.");
      return;
    }
    commit(
      changed(
        draftRef.current,
        row,
        key,
        value,
        targetFor(row, targets, draftRef.current),
      ),
    );
  }
  function changeTarget(row: ProductRow, target: Target) {
    if (
      columns.some(
        (c) => c.offer && Object.hasOwn(drafts[row.id]?.changes ?? {}, c.key),
      )
    ) {
      setError(
        "ابتدا تغییرات قیمت و موجودی این ردیف را ذخیره یا لغو کنید، سپس مقصد را عوض کنید.",
      );
      return;
    }
    setTargets((current) => ({ ...current, [row.id]: target }));
  }
  function toggle(id: string) {
    setSelected((current) => {
      const next = { ...current };
      if (next[id]) delete next[id];
      else {
        const row = displayed.find((r) => r.id === id);
        if (row) next[id] = row;
      }
      return next;
    });
  }
  function togglePage() {
    setSelected((current) => {
      const next = { ...current },
        all = displayed.every((r) => next[r.id]);
      displayed.forEach((row) => {
        if (all) delete next[row.id];
        else next[row.id] = row;
      });
      return next;
    });
  }
  function reset(id: string) {
    const next = { ...draftRef.current };
    delete next[id];
    commit(next);
  }
  function undo(redo = false) {
    const source = redo ? future : past,
      destination = redo ? past : future,
      next = source.current.pop();
    if (next) {
      destination.current.push(draftRef.current);
      draftRef.current = next;
      setDrafts(next);
      setPreview(null);
      setRowErrors({});
    }
  }
  function apply(operation: BulkOperation) {
    let next = draftRef.current;
    const column = operationFields.find((c) => c.key === operation.field);
    if (!column) return;
    const amount = Number(normalizeDigits(operation.value));
    if (
      column.kind === "number" &&
      operation.operation !== "clear" &&
      (!operation.value.trim() || !Number.isFinite(amount) || amount < 0)
    ) {
      setError("مقدار عددی معتبر و غیرمنفی وارد کنید.");
      return;
    }
    if (operation.operation === "decrease_percent" && amount > 100) {
      setError("کاهش درصدی نمی‌تواند بیشتر از ۱۰۰ باشد.");
      return;
    }
    if (
      new Set([...Object.keys(next), ...selection.map((r) => r.id)]).size > 200
    ) {
      setError("در هر نوبت حداکثر ۲۰۰ محصول را ویرایش کنید.");
      return;
    }
    for (const row of selection) {
      const target = targetFor(row, targets, next);
      if (column.offer && !target.offerId) {
        setError(`برای «${row.name}» پیشنهاد فروش ثبت نشده است.`);
        return;
      }
      const original = Object.hasOwn(next[row.id]?.changes ?? {}, column.key)
        ? next[row.id].changes[column.key]
        : baseValue(next[row.id]?.row ?? row, column.key, target);
      let value: unknown = operation.value;
      if (operation.operation === "clear") value = null;
      else if (column.kind === "boolean") value = operation.value === "true";
      else if (column.kind === "date") {
        const date = new Date(operation.value);
        if (Number.isNaN(date.getTime())) {
          setError("تاریخ معتبر وارد کنید.");
          return;
        }
        value = date.toISOString();
      } else if (column.kind === "number") {
        const base = Number(original ?? 0);
        const adjusted =
          operation.operation === "set"
            ? amount
            : operation.operation === "add"
              ? base + amount
              : operation.operation === "subtract"
                ? base - amount
                : operation.operation === "increase_percent"
                  ? base * (1 + amount / 100)
                  : base * (1 - amount / 100);
        const step = column.group === "pricing" ? operation.round : 1;
        value = Math.max(0, Math.round(adjusted / step) * step);
        if (!Number.isSafeInteger(value)) {
          setError("مقدار محاسبه‌شده خارج از محدوده مجاز است.");
          return;
        }
      } else if (operation.operation === "append")
        value = String(original ?? "") + operation.value;
      else if (operation.operation === "prepend")
        value = operation.value + String(original ?? "");
      else if (operation.operation === "replace" && operation.find)
        value = String(original ?? "").replaceAll(operation.find, () => operation.value);
      next = changed(next, row, column.key, value, target);
    }
    commit(next);
    setMessage(
      "عملیات به پیش‌نویس اضافه شد؛ قبل از ثبت، پیش‌نمایش را بررسی کنید.",
    );
    setError("");
  }
  function paste(rowIndex: number, columnIndex: number, text: string) {
    let next = draftRef.current;
    const matrix = text
      .replace(/\r/g, "")
      .replace(/\n$/, "")
      .split("\n")
      .map((line) => line.split("\t"));
    for (let i = 0; i < matrix.length; i++)
      for (let j = 0; j < matrix[i].length; j++) {
        const row = displayed[rowIndex + i],
          column = activeColumns[columnIndex + j];
        if (!row || !column) continue;
        const raw = matrix[i][j];
        let value: unknown = raw;
        if (column.kind === "number") {
          value =
            raw.trim() === "" && column.nullable
              ? null
              : Number(normalizeDigits(raw));
          if (
            value !== null &&
            (!Number.isSafeInteger(value) || Number(value) < 0)
          ) {
            setError(
              "داده عددی نامعتبر در متن چسبانده‌شده؛ هیچ مقداری اعمال نشد.",
            );
            return;
          }
        } else if (column.kind === "boolean")
          value = ["true", "1", "بله", "روشن"].includes(raw.toLowerCase());
        else if (column.kind !== "text") continue;
        const target = targetFor(row, targets, next);
        if (column.offer && !target.offerId) continue;
        next = changed(next, row, column.key, value, target);
      }
    if (Object.keys(next).length > 200) {
      setError("حداکثر ۲۰۰ ردیف در هر نوبت قابل ویرایش است.");
      return;
    }
    commit(next);
    setMessage("مقادیر جدول به پیش‌نویس اضافه شد.");
  }
  function validationError(reason: unknown) {
    setError(messageOf(reason));
    if (!(reason instanceof ApiValidationError)) return;
    const changes = payload(draftRef.current);
    const errors: Record<string, string> = {};
    Object.entries(reason.errors).forEach(([key, messages]) => {
      const match = key.match(/^rows\.(\d+)\./);
      const row = match ? changes[Number(match[1])] : null;
      if (row)
        errors[row.id] = [
          ...(errors[row.id] ? [errors[row.id]] : []),
          ...messages,
        ].join(" ");
    });
    setRowErrors(errors);
  }
  async function inspect() {
    setWorking(true);
    setError("");
    try {
      const result = await previewBulkUpdate(payload(draftRef.current));
      setPreview(result);
      setRowErrors(
        Object.fromEntries(result.errors.map((e) => [e.id, e.message])),
      );
      setDialog("preview");
    } catch (reason) {
      validationError(reason);
    } finally {
      setWorking(false);
    }
  }
  async function save() {
    setWorking(true);
    setError("");
    const validIds = new Set(preview?.rows.map((row) => row.id));
    const batchRows = payload(draftRef.current).filter((row) =>
      validIds.has(row.id),
    );
    const signature = JSON.stringify(batchRows);
    if (!requestRef.current || requestRef.current.signature !== signature)
      requestRef.current = { signature, key: crypto.randomUUID() };
    try {
      const result = await advancedBulkUpdate(
        batchRows,
        requestRef.current.key,
      );
      const next = { ...draftRef.current };
      result.saved_ids.forEach((id) => delete next[id]);
      draftRef.current = next;
      setDrafts(next);
      past.current = [];
      future.current = [];
      setRowErrors(
        Object.fromEntries(
          [...(preview?.errors ?? []), ...result.errors].map((e) => [
            e.id,
            e.message,
          ]),
        ),
      );
      setMessage(
        `${fa(result.updated)} محصول ذخیره شد${result.failed ? `؛ ${fa(result.failed)} ردیف نیاز به بررسی دارد` : ""}.`,
      );
      setDialog(null);
      setPreview(null);
      requestRef.current = null;
      setSelected({});
      reload();
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setWorking(false);
    }
  }
  async function showHistory() {
    setWorking(true);
    try {
      setHistory(await bulkEditHistory());
      setDialog("history");
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setWorking(false);
    }
  }
  async function restoreBatch(batch: BulkBatch) {
    if (dirtyCount) {
      setError("ابتدا تغییرات فعلی را ذخیره یا لغو کنید.");
      return;
    }
    if (!window.confirm("تغییرات ثبت‌شده این عملیات بازگردانی شود؟")) return;
    setWorking(true);
    try {
      const result = await undoBulkEdit(batch.id);
      setMessage(`${fa(result.updated)} ردیف بازگردانی شد.`);
      setError(result.errors.map((e) => e.message).join(" "));
      setHistory(await bulkEditHistory());
      reload();
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setWorking(false);
    }
  }
  function exportCsv() {
    const source = selection.length ? selection : displayed;
    const lines = [
      ["id", "name", ...activeColumns.map((c) => c.key)],
      ...source.map((row) => [
        row.id,
        drafts[row.id]?.changes.name ?? row.name,
        ...activeColumns.map((c) =>
          Object.hasOwn(drafts[row.id]?.changes ?? {}, c.key)
            ? drafts[row.id].changes[c.key]
            : baseValue(row, c.key, targetFor(row, targets, drafts)),
        ),
      ]),
    ];
    const blob = new Blob(
      [
        "\ufeff" +
          lines.map((line) => line.map(csvValue).join(",")).join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = "bartardigital-products.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function saveView() {
    if (!viewName.trim()) return;
    const next = [
      ...views.filter((v) => v.name !== viewName.trim()),
      { name: viewName.trim(), filters, columns: visibleColumns },
    ].slice(-12);
    try {
      localStorage.setItem("bd.bulk.views.v15", JSON.stringify(next));
      setViews(next);
      setViewName("");
      setMessage("نما در همین مرورگر ذخیره شد.");
    } catch {
      setError("مرورگر اجازه ذخیره نما را نمی‌دهد.");
    }
  }
  async function fetchDalga() {
    setWorking(true);
    cancelDalga.current = false;
    setDalgaResults([]);
    for (const row of selection.slice(0, 20)) {
      if (cancelDalga.current) break;
      const reference = String(
        drafts[row.id]?.changes.pricing_reference ??
          row.pricing_reference ??
          "",
      );
      try {
        if (!reference) throw new Error("شناسه دالگا ثبت نشده است.");
        const data = await dalgaProductPreview({
          reference,
          category: dalgaCategory,
        });
        if (!cancelDalga.current)
          setDalgaResults((current) => [
            ...current,
            {
              row,
              price: Number(data.sell_price ?? 0),
              buy: Number(data.buy_price ?? 0),
              source: String(data.sell_source ?? ""),
            },
          ]);
      } catch (reason) {
        if (!cancelDalga.current)
          setDalgaResults((current) => [
            ...current,
            { row, price: 0, buy: 0, source: "", error: messageOf(reason) },
          ]);
      }
    }
    setWorking(false);
  }
  function applyDalga() {
    let next = draftRef.current;
    for (const result of dalgaResults) {
      if (result.error || result.price <= 0) continue;
      const target = targetFor(result.row, targets, next);
      if (!target.offerId) continue;
      const ownCost = Number(
        next[result.row.id]?.changes.buy_price ?? result.row.buy_price ?? 0,
      );
      const cost = ownCost > 0 ? ownCost : result.buy;
      const profit = Number(
        next[result.row.id]?.changes.min_profit ?? result.row.min_profit ?? 0,
      );
      next = changed(
        next,
        result.row,
        "price",
        Math.max(result.price, cost + profit),
        target,
      );
    }
    if (Object.keys(next).length > 200) {
      setError("ابتدا تغییرات فعلی را ذخیره کنید.");
      return;
    }
    commit(next);
    setDialog(null);
    setMessage(
      "قیمت‌های دالگا با رعایت قیمت خرید و حداقل سود به پیش‌نویس اضافه شد.",
    );
  }
  return (
    <div className="page wide bulkStudio">
      <div className="bulkHeading">
        <div>
          <div className="bulkBreadcrumb">
            <Link href="/products">محصولات</Link>
            <span>/</span>
            <span>ویرایش گروهی</span>
          </div>
          <h1>
            میز کار محصولات <span>ویرایش گروهی</span>
          </h1>
          <p>قیمت، موجودی و انتشار؛ با کنترل تغییرات قبل از ذخیره.</p>
        </div>
        <div className="pageActions">
          <button
            className="secondary"
            type="button"
            onClick={() => void showHistory()}
            disabled={working}
          >
            <Icon name="refresh" />
            تاریخچه
          </button>
          <Link className="primary" href="/products/new">
            <Icon name="plus" />
            محصول جدید
          </Link>
        </div>
      </div>
      <div className="bulkWorkArea" hidden={dialog !== null && dialog !== "discard"}>
      <div className="bulkOverview">
        <div>
          <span>نتایج فیلتر</span>
          <strong>{fa(total)}</strong>
        </div>
        <div>
          <span>انتخاب‌شده</span>
          <strong>{fa(selection.length)}</strong>
        </div>
        <div>
          <span>تغییرات ذخیره‌نشده</span>
          <strong>{fa(dirtyCount)}</strong>
        </div>
        <div className="bulkOverviewHint">
          <Icon name="bulk" />
          <span>
            امکان چسباندن چند سلول از Excel
            <br />
            <small>مبالغ به تومان · موجودی پس از کسر رزرو</small>
          </span>
        </div>
      </div>
      {error ? (
        <div className="bulkNotice error" role="alert">
          {error}
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="بستن خطا"
          >
            ×
          </button>
        </div>
      ) : null}
      {message ? (
        <div className="bulkNotice" role="status">
          {message}
          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="بستن پیام"
          >
            ×
          </button>
        </div>
      ) : null}
      <section className="bulkFilterPanel">
        <div className="bulkSearchLine">
          <label className="bulkSearch">
            <Icon name="search" />
            <input
              aria-label="جستجوی نام یا شناسه کالا"
              placeholder="نام محصول یا شناسه کالا را جستجو کنید"
              value={filters.q}
              onChange={(e) => filter("q", e.target.value)}
            />
          </label>
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={reload}
            aria-label="تازه‌سازی محصولات"
          >
            <Icon name="refresh" />
          </button>
          <button
            className="secondary"
            type="button"
            onClick={() => setDialog("columns")}
          >
            <Icon name="fields" />
            ستون‌ها و نماها
          </button>
        </div>
        <div className="bulkFiltersLine">
          <label>
            دسته‌بندی
            <select
              value={filters.category}
              onChange={(e) => filter("category", e.target.value)}
            >
              <option value="">همه دسته‌ها</option>
              {options.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            برند
            <select
              value={filters.brand}
              onChange={(e) => filter("brand", e.target.value)}
            >
              <option value="">همه برندها</option>
              {options.brands.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            انتشار
            <select
              value={filters.status}
              onChange={(e) => filter("status", e.target.value)}
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="published">منتشرشده</option>
              <option value="draft">پیش‌نویس</option>
              <option value="archived">بایگانی</option>
            </select>
          </label>
          <label>
            قیمت‌گذاری
            <select
              value={filters.pricing}
              onChange={(e) => filter("pricing", e.target.value)}
            >
              <option value="">همه محصولات</option>
              <option value="auto">خودکار</option>
              <option value="manual">دستی</option>
              <option value="missing_reference">بدون شناسه دالگا</option>
            </select>
          </label>
          <label>
            موجودی
            <select
              value={filters.stock}
              onChange={(e) => filter("stock", e.target.value)}
            >
              <option value="">همه</option>
              <option value="in_stock">موجود</option>
              <option value="out_of_stock">ناموجود</option>
              <option value="low_stock">کمبود موجودی</option>
            </select>
          </label>
          <button
            type="button"
            className="textButton"
            onClick={() => {
              setFilters(initialFilters);
              setPage(1);
            }}
          >
            پاک کردن فیلترها
          </button>
        </div>
      </section>
      {selection.length ? (
        <BulkActions
          count={selection.length}
          options={options}
          disabled={working}
          onApply={apply}
        />
      ) : null}
      <div className="bulkTableToolbar">
        <div className="bulkSegment">
          <button
            type="button"
            className={!onlyChanged ? "active" : ""}
            onClick={() => setOnlyChanged(false)}
          >
            همه نتایج
          </button>
          <button
            type="button"
            className={onlyChanged ? "active" : ""}
            onClick={() => setOnlyChanged(true)}
          >
            تغییرات <b>{fa(dirtyCount)}</b>
          </button>
        </div>
        <div className="bulkToolbarActions">
          <button
            type="button"
            className="textButton"
            onClick={exportCsv}
            disabled={!displayed.length}
          >
            <Icon name="reports" />
            خروجی CSV
          </button>
          <button
            type="button"
            className="secondary"
            disabled={!selection.length || working}
            onClick={() => {
              setDalgaResults([]);
              setDialog("dalga");
            }}
          >
            <Icon name="pricing" />
            دریافت از دالگا
          </button>
          {selection.length ? (
            <button
              type="button"
              className="textButton"
              onClick={() => setSelected({})}
            >
              لغو انتخاب
            </button>
          ) : null}
        </div>
      </div>
      <BulkGrid
        rows={displayed}
        drafts={drafts}
        columns={activeColumns}
        options={options}
        warehouses={warehouseRows}
        targets={targets}
        selected={Object.keys(selected)}
        errors={rowErrors}
        busy={working}
        onSelect={toggle}
        onSelectPage={togglePage}
        onEdit={edit}
        onTarget={changeTarget}
        onReset={reset}
        onPaste={paste}
      />
      <div className="bulkPagination">
        <span>
          {loading
            ? "در حال دریافت…"
            : onlyChanged
              ? `${fa(displayed.length)} ردیف تغییرکرده`
              : `صفحه ${fa(page)} از ${fa(lastPage)} · ${fa(total)} محصول`}
        </span>
        <label>
          تعداد در صفحه
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setPage(1);
            }}
          >
            {[25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {fa(n)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="secondary"
          disabled={page <= 1 || loading || onlyChanged}
          onClick={() => setPage((p) => p - 1)}
        >
          قبلی
        </button>
        <button
          type="button"
          className="secondary"
          disabled={page >= lastPage || loading || onlyChanged}
          onClick={() => setPage((p) => p + 1)}
        >
          بعدی
        </button>
      </div>
      <div className="bulkSaveDock">
        <span>
          <strong>{fa(dirtyCount)} محصول</strong>
          <small>
            {dirtyCount
              ? "تغییرات هنوز ثبت نشده‌اند"
              : "همه تغییرات ذخیره شده‌اند"}
          </small>
        </span>
        <div>
          <button
            type="button"
            className="secondary"
            disabled={!past.current.length || working}
            onClick={() => undo()}
          >
            برگشت
          </button>
          <button
            type="button"
            className="secondary"
            disabled={!future.current.length || working}
            onClick={() => undo(true)}
          >
            انجام دوباره
          </button>
          <button
            type="button"
            className="textButton"
            disabled={!dirtyCount || working}
            onClick={() => setDialog("discard")}
          >
            لغو تغییرات
          </button>
          <button
            ref={previewButton}
            type="button"
            className="primary"
            disabled={!dirtyCount || working}
            onClick={() => void inspect()}
          >
            {working ? "در حال بررسی…" : "پیش‌نمایش و ذخیره"}
            <kbd>Ctrl S</kbd>
          </button>
        </div>
      </div>
      </div>
      {dialog === "columns" ? (
        <BulkSection
          title="ستون‌ها و نماهای شخصی"
          onClose={() => setDialog(null)}
        >
          <div className="bulkColumnChoices">
            {columns.map((c) => (
              <label key={c.key}>
                <input
                  type="checkbox"
                  checked={visibleColumns.includes(c.key)}
                  onChange={(e) =>
                    setVisibleColumns((current) =>
                      e.target.checked
                        ? [...current, c.key]
                        : current.filter((k) => k !== c.key),
                    )
                  }
                />
                {c.label}
              </label>
            ))}
          </div>
          <div className="bulkViewForm">
            <input
              aria-label="نام نما"
              placeholder="نام نمای جدید"
              value={viewName}
              onChange={(e) => setViewName(e.target.value)}
            />
            <button type="button" className="primary" onClick={saveView}>
              ذخیره نما
            </button>
          </div>
          <div className="bulkSavedViews">
            {views.map((view) => (
              <div key={view.name}>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setFilters(view.filters);
                    setVisibleColumns(view.columns);
                    setPage(1);
                    setDialog(null);
                  }}
                >
                  {view.name}
                </button>
                <button
                  type="button"
                  aria-label={`حذف نمای ${view.name}`}
                  onClick={() => {
                    const next = views.filter((v) => v.name !== view.name);
                    try {
                      localStorage.setItem(
                        "bd.bulk.views.v15",
                        JSON.stringify(next),
                      );
                      setViews(next);
                    } catch {
                      setError("حذف نما انجام نشد.");
                    }
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </BulkSection>
      ) : null}
      {dialog === "preview" && preview ? (
        <BulkSection
          title="بررسی تغییرات قبل از ثبت"
          busy={working}
          onClose={() => {
            if (!working) setDialog(null);
          }}
        >
          <p className="bulkDialogIntro">
            {fa(preview.valid)} ردیف آماده ثبت
            {preview.failed
              ? ` · ${fa(preview.failed)} ردیف نامعتبر حفظ می‌شود`
              : ""}
          </p>
          <div className="bulkDiffList">
            {preview.rows.map((row) => (
              <article key={row.id}>
                <h3>{row.name}</h3>
                {row.fields.map((field) => (
                  <div key={field.field}>
                    <span>{labels[field.field] ?? field.field}</span>
                    <del dir="auto">{printable(field.before)}</del>
                    <b dir="auto">{printable(field.after)}</b>
                  </div>
                ))}
              </article>
            ))}
            {preview.errors.map((item) => (
              <p className="bulkRowError" key={item.id}>
                {drafts[item.id]?.row.name}: {item.message}
              </p>
            ))}
          </div>
          {error ? (
            <p role="alert" className="bulkRowError">
              {error}
            </p>
          ) : null}
          <footer>
            <button
              className="secondary"
              type="button"
              disabled={working}
              onClick={() => setDialog(null)}
            >
              ادامه ویرایش
            </button>
            <button
              className="primary"
              type="button"
              disabled={!preview.valid || working}
              onClick={() => void save()}
            >
              {working ? "در حال ذخیره…" : `ثبت ${fa(preview.valid)} محصول`}
            </button>
          </footer>
        </BulkSection>
      ) : null}
      {dialog === "history" ? (
        <BulkSection
          title="تاریخچه عملیات من"
          busy={working}
          onClose={() => {
            if (!working) setDialog(null);
          }}
        >
          <div className="bulkHistoryList">
            {history.map((batch) => (
              <article key={batch.id}>
                <div>
                  <strong>
                    {fa(batch.updated)} محصول ·{" "}
                    {batch.status.includes("reverted")
                      ? "بازگردانی‌شده"
                      : "ثبت تغییرات"}
                  </strong>
                  <small>
                    {new Date(batch.created_at).toLocaleString("fa-IR")}
                    {batch.failed ? ` · ${fa(batch.failed)} خطا` : ""}
                  </small>
                </div>
                <button
                  type="button"
                  className="secondary"
                  disabled={!batch.can_undo || working || !!dirtyCount}
                  onClick={() => void restoreBatch(batch)}
                >
                  بازگردانی
                </button>
              </article>
            ))}
            {!history.length ? <p>هنوز عملیاتی ثبت نشده است.</p> : null}
            {error ? <p className="bulkRowError">{error}</p> : null}
          </div>
        </BulkSection>
      ) : null}
      {dialog === "dalga" ? (
        <BulkSection
          title="پیش‌نمایش قیمت‌های دالگا"
          onClose={() => {
            cancelDalga.current = true;
            setDialog(null);
          }}
        >
          <p className="bulkDialogIntro">
            حداکثر ۲۰ محصول انتخاب‌شده در هر نوبت بررسی می‌شود. قیمت‌ها تا زمان
            ثبت نهایی تغییر نمی‌کنند.
          </p>
          <div className="bulkViewForm">
            <label>
              کلید دسته در دالگا
              <input
                value={dalgaCategory}
                onChange={(e) => setDalgaCategory(e.target.value)}
                disabled={working}
              />
            </label>
            <button
              type="button"
              className="primary"
              disabled={working || !dalgaCategory}
              onClick={() => void fetchDalga()}
            >
              {working ? "در حال دریافت…" : "دریافت قیمت‌ها"}
            </button>
          </div>
          <div className="bulkHistoryList">
            {dalgaResults.map((item) => (
              <article key={item.row.id}>
                <div>
                  <strong>{item.row.name}</strong>
                  <small>
                    {item.error ??
                      (item.price > 0
                        ? `${fa(item.price)} تومان · ${item.source}`
                        : "قیمت معتبر دریافت نشد")}
                  </small>
                </div>
              </article>
            ))}
          </div>
          <footer>
            <button
              type="button"
              className="primary"
              disabled={
                working ||
                !dalgaResults.some((item) => !item.error && item.price > 0)
              }
              onClick={applyDalga}
            >
              افزودن قیمت‌های معتبر به پیش‌نویس
            </button>
          </footer>
        </BulkSection>
      ) : null}
      {dialog === "discard" ? (
        <PanelDialog
          title="لغو تغییرات ذخیره‌نشده"
          onClose={() => setDialog(null)}
        >
          <p className="bulkDialogIntro">
            تغییرات {fa(dirtyCount)} محصول حذف شود؟ اطلاعات ذخیره‌شده فروشگاه
            تغییری نمی‌کند.
          </p>
          <footer>
            <button
              type="button"
              className="secondary"
              onClick={() => setDialog(null)}
            >
              ادامه ویرایش
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                commit({});
                setDialog(null);
              }}
            >
              لغو پیش‌نویس
            </button>
          </footer>
        </PanelDialog>
      ) : null}
    </div>
  );
}
