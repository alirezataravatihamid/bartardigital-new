"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  sellerFinance,
  sellerOffers,
  sellerOrders,
  sellerReturns,
  sellerShipments,
  updateSellerOffer,
  updateSellerReturn,
  updateSellerShipment,
  sellerWarehouses,
  sellerInventories,
  createSellerWarehouse,
  updateSellerWarehouse,
  deleteSellerWarehouse,
  adjustSellerInventory,
  type SellerFinanceData,
  type SellerOfferRow,
  type SellerOrderRow,
  type SellerReturnRow,
  type SellerShipmentRow,
  type SellerWarehouseRow,
  type SellerInventoryRow,
} from "@/lib/api";
import { MoneyInput } from "@/components/MoneyInput";
import { Icon } from "@/components/Icon";
import { csvValue } from "@/features/bulk-editor/model";

const toman = (value: number) =>
  `${new Intl.NumberFormat("fa-IR").format(value || 0)} تومان`;
const faDate = (value?: string | null) =>
  value
    ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
        new Date(value),
      )
    : "—";
const statusLabel: Record<string, string> = {
  active: "فعال",
  inactive: "غیرفعال",
  out_of_stock: "ناموجود",
  pending: "در انتظار",
  processing: "در حال پردازش",
  shipped: "ارسال‌شده",
  completed: "تکمیل‌شده",
  preparing: "در حال آماده‌سازی",
  ready: "آماده ارسال",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  paid: "پرداخت‌شده",
  unpaid: "پرداخت‌نشده",
  requested: "درخواست جدید",
  approved: "پذیرش اولیه",
  rejected: "رد شده",
  received: "دریافت شده",
  refunded: "بازپرداخت شده",
};
function exportSettlements(rows: SellerFinanceData["settlements"]) {
  const records = [
    ["شناسه تسویه", "از تاریخ", "تا تاریخ", "فروش", "کمیسیون", "اصلاح", "خالص", "وضعیت", "سررسید", "پرداخت"],
    ...rows.map((row) => [
      row.reference, row.period_from, row.period_to, row.gross_amount,
      row.commission_amount, row.adjustment_amount, row.net_amount,
      statusLabel[row.status] || row.status, row.due_at, row.paid_at,
    ]),
  ];
  const report = new Blob(["\uFEFF", records.map((row) => row.map(csvValue).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" });
  const href = URL.createObjectURL(report);
  const link = document.createElement("a");
  link.href = href;
  link.download = "bartardigital-settlements.csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

const moduleMeta: Record<string, { title: string; description: string }> = {
  products: {
    title: "کالاهای من",
    description: "کالاها و تنوع‌هایی که در مارکت‌پلیس عرضه می‌کنید.",
  },
  offers: {
    title: "پیشنهادهای فروش",
    description: "قیمت، گارانتی، وضعیت و موجودی هر Offer را مدیریت کنید.",
  },
  pricing: {
    title: "قیمت‌گذاری",
    description:
      "قیمت رقابتی و قیمت قبل از تخفیف را با کنترل کامل به‌روزرسانی کنید.",
  },
  inventory: {
    title: "موجودی و انبار",
    description: "موجودی قابل فروش و حد هشدار هر کالا را مدیریت کنید.",
  },
  orders: {
    title: "سفارش‌ها",
    description: "سفارش‌های شامل کالاهای فروشگاه شما و وضعیت پردازش آن‌ها.",
  },
  shipments: {
    title: "ارسال‌ها",
    description: "آماده‌سازی، حامل و کد رهگیری سفارش‌های فروشگاه.",
  },
  returns: {
    title: "مرجوعی‌ها",
    description:
      "درخواست‌های واقعی مرجوعی مشتریان را بررسی و تعیین تکلیف کنید.",
  },
  finance: {
    title: "مالی و تسویه",
    description: "فروش، کمیسیون، مانده قابل تسویه و تاریخچه تسویه‌ها.",
  },
};

export function SellerModuleClient({ module }: { module: string }) {
  const meta = moduleMeta[module] || {
    title: "پنل فروشنده",
    description: "مدیریت فروشگاه",
  };
  const offerMode = ["products", "offers", "pricing"].includes(module);
  const [offers, setOffers] = useState<SellerOfferRow[]>([]);
  const [orders, setOrders] = useState<SellerOrderRow[]>([]);
  const [shipments, setShipments] = useState<SellerShipmentRow[]>([]);
  const [returns, setReturns] = useState<SellerReturnRow[]>([]);
  const [finance, setFinance] = useState<SellerFinanceData | null>(null);
  const [settlementStatus, setSettlementStatus] = useState("");
  const [settlementReference, setSettlementReference] = useState("");
  const visibleSettlements = (finance?.settlements ?? []).filter((row) =>
    (!settlementStatus || row.status === settlementStatus)
    && row.reference.toLocaleLowerCase("fa-IR").includes(settlementReference.trim().toLocaleLowerCase("fa-IR")),
  );
  const [warehouses, setWarehouses] = useState<SellerWarehouseRow[]>([]);
  const [inventoryRows, setInventoryRows] = useState<SellerInventoryRow[]>([]);
  const [warehouseName, setWarehouseName] = useState("");
  const [warehouseCode, setWarehouseCode] = useState("");
  const [warehouseAddress, setWarehouseAddress] = useState("");
  const [stockWarehouseId, setStockWarehouseId] = useState("");
  const [stockOfferId, setStockOfferId] = useState("");
  const [stockQuantity, setStockQuantity] = useState(0);
  const [stockThreshold, setStockThreshold] = useState(2);
  const [editing, setEditing] = useState<SellerOfferRow | null>(null);
  const [shipmentEditing, setShipmentEditing] =
    useState<SellerShipmentRow | null>(null);
  const [returnEditing, setReturnEditing] = useState<SellerReturnRow | null>(
    null,
  );
  const [returnStatus, setReturnStatus] = useState("approved");
  const [returnNote, setReturnNote] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const openedShipment = useRef(false);
  const requestSequence = useRef(0);
  const load = useCallback(() => {
    const sequence = ++requestSequence.current;
    const current = () => sequence === requestSequence.current;
    let operation: Promise<void>;
    if (offerMode)
      operation = sellerOffers({ q: query }).then((result) => {
        if (current()) setOffers(result.data);
      });
    else if (module === "inventory")
      operation = Promise.all([
        sellerWarehouses(),
        sellerInventories(),
        sellerOffers({ q: query }),
      ]).then(([warehouseRows, inventoryData, offerData]) => {
        if (!current()) return;
        setWarehouses(warehouseRows);
        setInventoryRows(inventoryData);
        setOffers(offerData.data);
        setStockWarehouseId((value) => value || warehouseRows[0]?.id || "");
        setStockOfferId((value) => value || offerData.data[0]?.id || "");
      });
    else if (module === "orders")
      operation = sellerOrders().then((result) => {
        if (current()) setOrders(result.data);
      });
    else if (module === "shipments") {
      const target =
        new URLSearchParams(window.location.search).get("order") || undefined;
      operation = sellerShipments(target).then((rows) => {
        if (!current()) return;
        setShipments(rows);
        if (target && !openedShipment.current) {
          setShipmentEditing(rows.find((row) => row.id === target) || null);
          openedShipment.current = true;
        }
      });
    } else if (module === "returns")
      operation = sellerReturns().then((result) => {
        if (current()) setReturns(result.data);
      });
    else if (module === "finance")
      operation = sellerFinance().then((result) => {
        if (current()) setFinance(result);
      });
    else operation = Promise.resolve();
    return operation
      .then(() => {
        if (current()) setError("");
      })
      .catch((reason) => {
        if (current())
          setError(
            reason instanceof Error
              ? reason.message
              : "دریافت اطلاعات انجام نشد.",
          );
      });
  }, [module, query, offerMode]);
  useEffect(() => {
    void load();
    return () => {
      requestSequence.current++;
    };
  }, [load]);

  async function addWarehouse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!warehouseName.trim() || !warehouseCode.trim()) return;
    try {
      await createSellerWarehouse({
        name: warehouseName.trim(),
        code: warehouseCode.trim(),
        address_text: warehouseAddress.trim() || null,
      });
      setWarehouseName("");
      setWarehouseCode("");
      setWarehouseAddress("");
      await load();
      setToast("انبار جدید ثبت شد.");
    } catch (reason) {
      setToast(
        reason instanceof Error ? reason.message : "ثبت انبار انجام نشد.",
      );
    }
  }

  async function saveWarehouseStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stockWarehouseId || !stockOfferId) return;
    try {
      await adjustSellerInventory({
        offer_id: stockOfferId,
        warehouse_id: stockWarehouseId,
        quantity: Number(stockQuantity),
        low_stock_threshold: Number(stockThreshold),
        reason: "ویرایش از پنل فروشنده",
      });
      await load();
      setToast("موجودی انبار ثبت شد.");
    } catch (reason) {
      setToast(
        reason instanceof Error ? reason.message : "ثبت موجودی انجام نشد.",
      );
    }
  }

  async function editInventory(row: SellerInventoryRow) {
    const value = window.prompt(
      `موجودی جدید برای ${row.product.name || "کالا"} در ${row.warehouse?.name || "انبار"}`,
      String(row.quantity),
    );
    if (value === null || value.trim() === "" || Number.isNaN(Number(value)))
      return;
    try {
      await adjustSellerInventory({
        offer_id: row.offer_id,
        warehouse_id: row.warehouse_id,
        quantity: Math.max(0, Number(value)),
        low_stock_threshold: row.low_stock_threshold,
        reason: "ویرایش سریع موجودی",
      });
      await load();
      setToast("موجودی به‌روزرسانی شد.");
    } catch (reason) {
      setToast(
        reason instanceof Error
          ? reason.message
          : "به‌روزرسانی موجودی انجام نشد.",
      );
    }
  }

  async function saveOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    try {
      await updateSellerOffer(editing.id, {
        price: Number(editing.price),
        compare_at_price: editing.compare_at_price
          ? Number(editing.compare_at_price)
          : null,
        warranty: editing.warranty,
        status: editing.status,
        stock: Number(editing.stock),
        low_stock_threshold: Number(editing.low_stock_threshold),
      });
      setEditing(null);
      await load();
      setToast("پیشنهاد فروش به‌روزرسانی شد.");
    } catch (reason) {
      setToast(
        reason instanceof Error ? reason.message : "به‌روزرسانی انجام نشد.",
      );
    }
  }

  async function saveShipment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shipmentEditing) return;
    try {
      const current = shipmentEditing.shipment || {
        id: "",
        status: "preparing",
      };
      await updateSellerShipment(shipmentEditing.id, {
        status: current.status || "preparing",
        carrier_name: current.carrier_name || null,
        tracking_code: current.tracking_code || null,
        note: current.note || null,
      });
      setShipmentEditing(null);
      await load();
      setToast("اطلاعات ارسال به‌روزرسانی شد.");
    } catch (reason) {
      setToast(
        reason instanceof Error
          ? reason.message
          : "به‌روزرسانی ارسال انجام نشد.",
      );
    }
  }

  function openReturn(row: SellerReturnRow) {
    setReturnEditing(row);
    setReturnStatus(row.status === "requested" ? "approved" : row.status);
    setReturnNote(row.seller_note || "");
  }
  async function saveReturn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!returnEditing) return;
    try {
      await updateSellerReturn(returnEditing.id, {
        status: returnStatus,
        seller_note: returnNote || null,
      });
      setReturnEditing(null);
      await load();
      setToast("وضعیت مرجوعی به‌روزرسانی شد.");
    } catch (reason) {
      setToast(
        reason instanceof Error
          ? reason.message
          : "به‌روزرسانی مرجوعی انجام نشد.",
      );
    }
  }

  return (
    <div className="page sellerOpsPage">
      <div className="pageHead">
        <div>
          <small>عملیات فروشنده</small>
          <h1>{meta.title}</h1>
          <p>{meta.description}</p>
        </div>
      </div>
      {error ? <div className="panel errorBox">{error}</div> : null}

      {offerMode ? (
        <>
          <div className="sellerToolbar">
            <div className="sellerSearch">
              <span>
                <Icon name="search" />
              </span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="جست‌وجوی نام کالا یا تنوع…"
              />
            </div>
            <div className="sellerToolbarHint">
              {offers.length.toLocaleString("fa-IR")} پیشنهاد نمایش داده می‌شود
            </div>
          </div>
          <section className="sellerOfferGrid">
            {offers.map((offer) => (
              <article className="sellerOfferCard" key={offer.id}>
                <div className="sellerOfferMedia">
                  {offer.product.thumbnail_path ? (
                    <img
                      loading="lazy"
                      decoding="async"
                      src={offer.product.thumbnail_path}
                      alt=""
                    />
                  ) : (
                    <span>BD</span>
                  )}
                  <em className={`statusBadge ${offer.status}`}>
                    {statusLabel[offer.status] || offer.status}
                  </em>
                </div>
                <div className="sellerOfferBody">
                  <small>
                    {offer.product.brand || "بدون برند"} ·{" "}
                    {offer.product.category || "بدون دسته"}
                  </small>
                  <h3>{offer.product.name || "کالا"}</h3>
                  <p>
                    {offer.variant.name || offer.variant.sku || "نسخه اصلی"}
                  </p>
                  <div className="sellerOfferMetrics">
                    <div>
                      <span>قیمت فروش</span>
                      <b>{toman(offer.price)}</b>
                    </div>
                    <div>
                      <span>موجودی</span>
                      <b>{offer.stock.toLocaleString("fa-IR")} عدد</b>
                    </div>
                    <div>
                      <span>حد هشدار</span>
                      <b>{offer.low_stock_threshold.toLocaleString("fa-IR")}</b>
                    </div>
                  </div>
                </div>
                <footer>
                  <span>{offer.warranty || "بدون گارانتی ثبت‌شده"}</span>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setEditing({ ...offer })}
                  >
                    ویرایش سریع
                  </button>
                </footer>
              </article>
            ))}
            {!offers.length ? (
              <div className="panel emptyState">پیشنهاد فروشی پیدا نشد.</div>
            ) : null}
          </section>
        </>
      ) : null}

      {module === "inventory" ? (
        <>
          <div className="sellerWarehouseSummary">
            <div>
              <small>تعداد انبارها</small>
              <strong>{warehouses.length.toLocaleString("fa-IR")}</strong>
            </div>
            <div>
              <small>موجودی قابل فروش</small>
              <strong>
                {warehouses
                  .reduce((sum, row) => sum + row.available_total, 0)
                  .toLocaleString("fa-IR")}{" "}
                عدد
              </strong>
            </div>
            <div>
              <small>رزروشده</small>
              <strong>
                {warehouses
                  .reduce((sum, row) => sum + row.reserved_total, 0)
                  .toLocaleString("fa-IR")}{" "}
                عدد
              </strong>
            </div>
          </div>
          <form className="sellerWarehouseCreate panel" onSubmit={addWarehouse}>
            <label>
              نام انبار
              <input
                value={warehouseName}
                onChange={(e) => setWarehouseName(e.target.value)}
                placeholder="نام انبار"
                required
              />
            </label>
            <label>
              کد یکتا
              <input
                dir="ltr"
                value={warehouseCode}
                onChange={(e) =>
                  setWarehouseCode(e.target.value.replace(/\s+/g, "-"))
                }
                placeholder="tehran-01"
                required
              />
            </label>
            <label>
              آدرس
              <input
                value={warehouseAddress}
                onChange={(e) => setWarehouseAddress(e.target.value)}
                placeholder="آدرس یا توضیح محل انبار"
              />
            </label>
            <button className="primary" type="submit">
              افزودن انبار
            </button>
          </form>
          <section className="sellerWarehouses">
            {warehouses.map((row) => (
              <article className="sellerWarehouseCard" key={row.id}>
                <header>
                  <div>
                    <b>{row.name}</b>
                    <small>{row.code}</small>
                  </div>
                  <em
                    className={`statusBadge ${row.is_active ? "active" : "inactive"}`}
                  >
                    {row.is_active ? "فعال" : "غیرفعال"}
                  </em>
                </header>
                <p>{row.address?.text || "آدرسی ثبت نشده است."}</p>
                <div className="ruleStats">
                  <span>
                    <small>SKU</small>
                    <b>{row.inventories_count.toLocaleString("fa-IR")}</b>
                  </span>
                  <span>
                    <small>قابل فروش</small>
                    <b>{row.available_total.toLocaleString("fa-IR")}</b>
                  </span>
                  <span>
                    <small>رزرو</small>
                    <b>{row.reserved_total.toLocaleString("fa-IR")}</b>
                  </span>
                </div>
                <footer>
                  <button
                    className="secondary"
                    type="button"
                    onClick={async () => {
                      await updateSellerWarehouse(row.id, {
                        is_active: !row.is_active,
                      });
                      await load();
                    }}
                  >
                    {row.is_active ? "غیرفعال کردن" : "فعال کردن"}
                  </button>
                  <button
                    className="secondary danger"
                    type="button"
                    onClick={async () => {
                      if (!window.confirm("این انبار حذف شود؟")) return;
                      try {
                        await deleteSellerWarehouse(row.id);
                        await load();
                      } catch (reason) {
                        setToast(
                          reason instanceof Error
                            ? reason.message
                            : "حذف انبار انجام نشد.",
                        );
                      }
                    }}
                  >
                    حذف
                  </button>
                </footer>
              </article>
            ))}
          </section>
          <form
            className="panel sellerWarehouseCreate"
            onSubmit={saveWarehouseStock}
          >
            <label>
              انبار
              <select
                value={stockWarehouseId}
                onChange={(e) => setStockWarehouseId(e.target.value)}
                required
              >
                <option value="">انتخاب انبار</option>
                {warehouses
                  .filter((x) => x.is_active)
                  .map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              کالا / Offer
              <select
                value={stockOfferId}
                onChange={(e) => setStockOfferId(e.target.value)}
                required
              >
                <option value="">انتخاب کالا</option>
                {offers.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.product.name} —{" "}
                    {row.variant.name || row.variant.sku || "اصلی"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              موجودی
              <MoneyInput
                suffix="عدد"
                value={stockQuantity}
                onValueChange={(value) => setStockQuantity(value || 0)}
              />
            </label>
            <label>
              حد هشدار
              <MoneyInput
                suffix="عدد"
                value={stockThreshold}
                onValueChange={(value) => setStockThreshold(value || 0)}
              />
            </label>
            <button className="primary" type="submit">
              ثبت موجودی در انبار
            </button>
          </form>
          <section className="sellerInventoryGrid">
            {inventoryRows.map((row) => (
              <article
                key={row.id}
                className={`sellerInventoryRow ${row.available_quantity <= row.low_stock_threshold ? "lowStockRow" : ""}`}
              >
                <span>
                  <b>{row.product.name || "کالا"}</b>
                  <small>
                    {row.variant.name || row.variant.sku || "تنوع اصلی"}
                  </small>
                </span>
                <span className="inventoryWarehouse">
                  <b>{row.warehouse?.name || "انبار"}</b>
                  <small>{row.warehouse?.code}</small>
                </span>
                <span>
                  <small>کل</small>
                  <b>{row.quantity.toLocaleString("fa-IR")}</b>
                </span>
                <span>
                  <small>رزرو</small>
                  <b>{row.reserved_quantity.toLocaleString("fa-IR")}</b>
                </span>
                <span>
                  <small>قابل فروش</small>
                  <b>{row.available_quantity.toLocaleString("fa-IR")}</b>
                </span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => void editInventory(row)}
                >
                  ویرایش
                </button>
              </article>
            ))}
            {!inventoryRows.length ? (
              <div className="panel emptyState">
                برای انبارهای شما هنوز موجودی تفکیک‌شده ثبت نشده است.
              </div>
            ) : null}
          </section>
        </>
      ) : null}

      {module === "orders" ? (
        <section className="sellerOrderGrid">
          {orders.map((order) => (
            <article className="sellerOrderCard" key={order.id}>
              <header>
                <div>
                  <small>شماره سفارش</small>
                  <b>{order.number}</b>
                </div>
                <em className={`statusBadge ${order.status}`}>
                  {statusLabel[order.status] || order.status}
                </em>
              </header>
              <div className="sellerOrderCustomer">
                <span>
                  <Icon name="user" />
                </span>
                <div>
                  <b>{order.customer_name || "مشتری"}</b>
                  <small>{order.mobile || "شماره ثبت نشده"}</small>
                </div>
              </div>
              <div className="sellerOrderItems">
                {order.items.map((item) => (
                  <div key={item.id}>
                    <span>
                      <b>{item.product_name}</b>
                      <small>
                        {item.variant_name} ×{" "}
                        {item.quantity.toLocaleString("fa-IR")}
                      </small>
                    </span>
                    <strong>{toman(item.line_total)}</strong>
                  </div>
                ))}
              </div>
              <footer>
                <div>
                  <small>سهم فروشگاه</small>
                  <strong>{toman(order.seller_total)}</strong>
                </div>
                <span>
                  {statusLabel[order.payment_status] || order.payment_status}
                </span>
              </footer>
            </article>
          ))}
          {!orders.length ? (
            <div className="panel emptyState">
              سفارشی برای این فروشنده ثبت نشده است.
            </div>
          ) : null}
        </section>
      ) : null}

      {module === "shipments" ? (
        <>
          <section className="sellerShipmentGrid">
            {shipments.map((order) => (
              <article key={order.id} className="sellerShipmentCard">
                <header>
                  <div>
                    <small>سفارش</small>
                    <b>{order.number}</b>
                  </div>
                  <em
                    className={`statusBadge ${order.shipment?.status || "preparing"}`}
                  >
                    {statusLabel[order.shipment?.status || "preparing"] ||
                      "آماده‌سازی"}
                  </em>
                </header>
                <div className="shipmentCustomer">
                  <b>{order.customer_name || order.mobile || "مشتری"}</b>
                  <small>
                    {order.items_count.toLocaleString("fa-IR")} قلم ·{" "}
                    {toman(order.seller_total)}
                  </small>
                </div>
                <p>{order.items.map((item) => item.product_name).join("، ")}</p>
                <div className="shipmentTracking">
                  <span>
                    حامل <b>{order.shipment?.carrier_name || "ثبت نشده"}</b>
                  </span>
                  <span>
                    کد رهگیری <b>{order.shipment?.tracking_code || "—"}</b>
                  </span>
                </div>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    setShipmentEditing({
                      ...order,
                      shipment: order.shipment
                        ? { ...order.shipment }
                        : { id: "", status: "preparing" },
                    })
                  }
                >
                  ثبت وضعیت و رهگیری
                </button>
              </article>
            ))}
            {!shipments.length ? (
              <div className="panel emptyState">
                سفارشی برای ارسال وجود ندارد.
              </div>
            ) : null}
          </section>
        </>
      ) : null}

      {module === "returns" ? (
        <section className="sellerReturnGrid">
          {returns.map((row) => (
            <article className="sellerReturnCard" key={row.id}>
              <header>
                <div>
                  <small>{row.order?.number || "سفارش"}</small>
                  <b>{row.order_item?.product_name || "کالا"}</b>
                  <span>{row.order_item?.variant_name || ""}</span>
                </div>
                <em className={`statusBadge ${row.status}`}>
                  {statusLabel[row.status] || row.status}
                </em>
              </header>
              <div className="sellerReturnReason">
                <span>دلیل مشتری</span>
                <strong>{row.reason}</strong>
                <p>{row.description || "توضیح بیشتری ثبت نشده است."}</p>
              </div>
              <div className="sellerReturnMeta">
                <span>
                  مشتری <b>{row.user?.name || "—"}</b>
                </span>
                <span>
                  مبلغ قلم <b>{toman(row.order_item?.line_total || 0)}</b>
                </span>
                <span>
                  ثبت <b>{faDate(row.created_at)}</b>
                </span>
              </div>
              {row.seller_note ? (
                <div className="sellerReturnNote">
                  یادداشت شما: {row.seller_note}
                </div>
              ) : null}
              <footer>
                <button
                  type="button"
                  className="primary"
                  onClick={() => openReturn(row)}
                >
                  {row.status === "requested"
                    ? "بررسی درخواست"
                    : "به‌روزرسانی وضعیت"}
                </button>
              </footer>
            </article>
          ))}
          {!returns.length ? (
            <div className="panel emptyState">
              درخواست مرجوعی فعالی وجود ندارد.
            </div>
          ) : null}
        </section>
      ) : null}

      {module === "finance" ? (
        <>
          {finance ? (
            <>
              <div className="sellerFinanceHero sellerBalanceCard">
                <div>
                  <small>مانده قابل تسویه</small>
                  <strong>{toman(finance.available_balance)}</strong>
                  <p>
                    بر اساس سفارش‌های پرداخت‌شده و تکمیل‌شده، پس از کمیسیون و
                    تسویه‌های انجام‌شده.
                  </p>
                </div>
                <span>
                  نرخ کمیسیون{" "}
                  <b>
                    {Number(finance.commission_rate).toLocaleString("fa-IR")}٪
                  </b>
                </span>
              </div>
              <div className="stats sellerFinanceStats">
                <div>
                  <small>فروش ناخالص</small>
                  <strong>{toman(finance.gross_sales)}</strong>
                </div>
                <div>
                  <small>کمیسیون</small>
                  <strong>{toman(finance.commission_total)}</strong>
                </div>
                <div>
                  <small>خالص فروش</small>
                  <strong>{toman(finance.net_sales)}</strong>
                </div>
                <div>
                  <small>تسویه پرداخت‌شده</small>
                  <strong>{toman(finance.paid_settlements)}</strong>
                </div>
                <div>
                  <small>تسویه در جریان</small>
                  <strong>{toman(finance.scheduled_settlements || 0)}</strong>
                </div>
              </div>
              <section className="panel sellerSettlementPanel">
                <div className="sectionTitleRow">
                  <div>
                    <h3>تاریخچه تسویه‌ها</h3>
                  </div>
                  <span>
                    مانده در انتظار تکمیل سفارش:{" "}
                    {toman(finance.pending_balance)}
                  </span>
                </div>
                <div className="sellerSettlementTools">
                  <label>
                    شناسه تسویه
                    <input type="search" value={settlementReference} onChange={(event) => setSettlementReference(event.target.value)} />
                  </label>
                  <label>
                    وضعیت
                    <select value={settlementStatus} onChange={(event) => setSettlementStatus(event.target.value)}>
                      <option value="">همه</option>
                      {["pending", "approved", "paid", "rejected", "cancelled"].map((status) => (
                        <option key={status} value={status}>{statusLabel[status]}</option>
                      ))}
                    </select>
                  </label>
                  <button className="secondary" type="button" disabled={!visibleSettlements.length} onClick={() => exportSettlements(visibleSettlements)}>
                    <Icon name="download" /> دریافت CSV
                  </button>
                </div>
                {visibleSettlements.length ? (
                  <div className="settlementList">
                    {visibleSettlements.map((row) => (
                      <div key={row.id}>
                        <span>
                          <b>{row.reference}</b>
                          <small>
                            {faDate(row.period_from)} تا {faDate(row.period_to)}
                          </small>
                        </span>
                        <span>
                          <b>{toman(row.net_amount)}</b>
                          <small>{statusLabel[row.status] || row.status}</small>
                        </span>
                        <time>
                          {row.paid_at
                            ? faDate(row.paid_at)
                            : row.due_at
                              ? `سررسید ${faDate(row.due_at)}`
                              : "—"}
                        </time>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="emptyState">
                    {finance.settlements.length ? "تسویه‌ای مطابق فیلتر پیدا نشد." : "هنوز رکورد تسویه‌ای ثبت نشده است."}
                  </div>
                )}
              </section>
            </>
          ) : (
            <div className="panel emptyState">در حال دریافت گزارش مالی…</div>
          )}
        </>
      ) : null}

      {editing ? (
        <div className="inlineEditorHost">
          <form
            className="editorSection inlineCrudForm sellerQuickEditor"
            onSubmit={saveOffer}
          >
            <header>
              <div>
                <small>ویرایش سریع</small>
                <h2>{editing.product.name}</h2>
                <p>{editing.variant.name || editing.variant.sku}</p>
              </div>
              <button
                className="secondary"
                type="button"
                onClick={() => setEditing(null)}
              >
                بستن
              </button>
            </header>
            <div className="formGrid three">
              <label>
                قیمت فروش
                <MoneyInput
                  value={editing.price}
                  onValueChange={(value) =>
                    setEditing({ ...editing, price: value || 0 })
                  }
                />
              </label>
              <label>
                قیمت قبل تخفیف
                <MoneyInput
                  value={editing.compare_at_price}
                  onValueChange={(value) =>
                    setEditing({ ...editing, compare_at_price: value })
                  }
                />
              </label>
              <label>
                موجودی
                <MoneyInput
                  suffix="عدد"
                  value={editing.stock}
                  onValueChange={(value) =>
                    setEditing({ ...editing, stock: value || 0 })
                  }
                />
              </label>
              <label>
                حد هشدار
                <MoneyInput
                  suffix="عدد"
                  value={editing.low_stock_threshold}
                  onValueChange={(value) =>
                    setEditing({ ...editing, low_stock_threshold: value || 0 })
                  }
                />
              </label>
              <label>
                گارانتی
                <input
                  value={editing.warranty || ""}
                  onChange={(event) =>
                    setEditing({ ...editing, warranty: event.target.value })
                  }
                />
              </label>
              <label>
                وضعیت
                <select
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as SellerOfferRow["status"],
                    })
                  }
                >
                  <option value="active">فعال</option>
                  <option value="inactive">غیرفعال</option>
                  <option value="out_of_stock">ناموجود</option>
                </select>
              </label>
            </div>
            <button className="primary" type="submit">
              ذخیره تغییرات
            </button>
          </form>
        </div>
      ) : null}

      {shipmentEditing ? (
        <form
          className="editorSection inlineCrudForm shipmentEditor"
          onSubmit={saveShipment}
        >
          <header>
            <div>
              <small>ارسال سفارش</small>
              <h2>ارسال سفارش {shipmentEditing.number}</h2>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={() => setShipmentEditing(null)}
            >
              بستن
            </button>
          </header>
          <div className="formGrid">
            <label>
              وضعیت
              <select
                value={shipmentEditing.shipment?.status || "preparing"}
                onChange={(e) =>
                  setShipmentEditing({
                    ...shipmentEditing,
                    shipment: {
                      ...(shipmentEditing.shipment || { id: "" }),
                      status: e.target.value,
                    },
                  })
                }
              >
                <option value="preparing">در حال آماده‌سازی</option>
                <option value="ready">آماده تحویل به حامل</option>
                <option value="shipped">ارسال شده</option>
                <option value="delivered">تحویل شده</option>
                <option value="cancelled">لغو ارسال</option>
              </select>
            </label>
            <label>
              شرکت/روش حمل
              <input
                value={shipmentEditing.shipment?.carrier_name || ""}
                onChange={(e) =>
                  setShipmentEditing({
                    ...shipmentEditing,
                    shipment: {
                      ...(shipmentEditing.shipment || {
                        id: "",
                        status: "preparing",
                      }),
                      carrier_name: e.target.value,
                    },
                  })
                }
              />
            </label>
            <label className="fullSpan">
              کد رهگیری
              <input
                dir="ltr"
                value={shipmentEditing.shipment?.tracking_code || ""}
                onChange={(e) =>
                  setShipmentEditing({
                    ...shipmentEditing,
                    shipment: {
                      ...(shipmentEditing.shipment || {
                        id: "",
                        status: "preparing",
                      }),
                      tracking_code: e.target.value,
                    },
                  })
                }
              />
            </label>
            <label className="fullSpan">
              یادداشت
              <textarea
                rows={4}
                value={shipmentEditing.shipment?.note || ""}
                onChange={(e) =>
                  setShipmentEditing({
                    ...shipmentEditing,
                    shipment: {
                      ...(shipmentEditing.shipment || {
                        id: "",
                        status: "preparing",
                      }),
                      note: e.target.value,
                    },
                  })
                }
              />
            </label>
          </div>
          <button className="primary" type="submit">
            ذخیره اطلاعات ارسال
          </button>
        </form>
      ) : null}

      {returnEditing ? (
        <form
          className="editorSection inlineCrudForm returnEditor"
          onSubmit={saveReturn}
        >
          <header>
            <div>
              <small>بررسی مرجوعی</small>
              <h2>{returnEditing.order_item?.product_name}</h2>
              <p>{returnEditing.reason}</p>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={() => setReturnEditing(null)}
            >
              بستن
            </button>
          </header>
          <div className="formGrid">
            <label>
              وضعیت
              <select
                value={returnStatus}
                onChange={(e) => setReturnStatus(e.target.value)}
              >
                <option value="approved">پذیرش اولیه</option>
                <option value="rejected">رد درخواست</option>
                <option value="received">کالا دریافت شد</option>
                <option value="refunded">بازپرداخت انجام شد</option>
              </select>
            </label>
            <label className="fullSpan">
              یادداشت فروشنده
              <textarea
                rows={5}
                value={returnNote}
                onChange={(e) => setReturnNote(e.target.value)}
                placeholder="نتیجه بررسی برای مشتری"
              />
            </label>
          </div>
          <button className="primary" type="submit">
            ثبت نتیجه بررسی
          </button>
        </form>
      ) : null}
      {toast ? (
        <button type="button" className="toast" onClick={() => setToast("")}>
          {toast}
        </button>
      ) : null}
    </div>
  );
}
