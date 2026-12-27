"use client";
import { useEffect, useState } from "react";
import {
  adjustInventory,
  createWarehouse,
  deleteWarehouse,
  inventories,
  inventoryMovements,
  operationSellers,
  updateWarehouse,
  warehouses,
  type InventoryMovementRow,
  type InventoryRow,
  type WarehouseRow,
} from "@/lib/api";
export default function WarehousesPage() {
  const [tab, setTab] = useState<"warehouses" | "inventory" | "movements">(
    "warehouses",
  );
  const [ws, setWs] = useState<WarehouseRow[]>([]);
  const [stock, setStock] = useState<InventoryRow[]>([]);
  const [moves, setMoves] = useState<InventoryMovementRow[]>([]);
  const [sellers, setSellers] = useState<Array<{ id: string; name: string }>>(
    [],
  );
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    code: "",
    seller_id: "",
    is_active: true,
  });
  const load = () =>
    Promise.all([
      warehouses({ per_page: 100 }),
      inventories({ per_page: 150 }),
      inventoryMovements({ per_page: 100 }),
      operationSellers(),
    ])
      .then(([a, b, c, d]) => {
        setWs(a.data);
        setStock(b.data);
        setMoves(c.data);
        setSellers(d);
      })
      .catch((e: unknown) =>
        setMessage(
          e instanceof Error ? e.message : "دریافت اطلاعات انبار انجام نشد.",
        ),
      );
  useEffect(() => {
    void load();
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createWarehouse({ ...form, seller_id: form.seller_id || null });
      setForm({ name: "", code: "", seller_id: "", is_active: true });
      setMessage("انبار ایجاد شد.");
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "ثبت انجام نشد");
    }
  };
  const changeStock = async (row: InventoryRow) => {
    const input = prompt(
      `موجودی جدید برای ${row.offer.variant?.product?.name || row.offer.variant?.name || "کالا"}`,
      String(row.quantity),
    );
    if (input === null) return;
    try {
      await adjustInventory(row.id, Number(input), "اصلاح دستی از پنل مدیریت");
      setMessage("موجودی به‌روزرسانی شد.");
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "خطا");
    }
  };
  return (
    <div className="page wide">
      <div className="pageHead">
        <div>
          <small>مدیریت انبار</small>
          <h1>مدیریت انبار و موجودی</h1>
          <p>
            چند انبار، موجودی رزروشده، هشدار کمبود و تاریخچه کامل گردش کالا.
          </p>
        </div>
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
      <div className="segmented">
        <button
          type="button"
          className={tab === "warehouses" ? "active" : ""}
          onClick={() => setTab("warehouses")}
        >
          انبارها
        </button>
        <button
          type="button"
          className={tab === "inventory" ? "active" : ""}
          onClick={() => setTab("inventory")}
        >
          موجودی کالا
        </button>
        <button
          type="button"
          className={tab === "movements" ? "active" : ""}
          onClick={() => setTab("movements")}
        >
          گردش موجودی
        </button>
      </div>
      {tab === "warehouses" ? (
        <div className="warehouseLayout">
          <form className="panel warehouseForm" onSubmit={submit}>
            <h3>افزودن انبار</h3>
            <label>
              نام
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              کد یکتا
              <input
                required
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
              />
            </label>
            <label>
              فروشنده
              <select
                value={form.seller_id}
                onChange={(e) =>
                  setForm({ ...form, seller_id: e.target.value })
                }
              >
                <option value="">انبار مرکزی</option>
                {sellers.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="checkLabel">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
              />{" "}
              فعال
            </label>
            <button className="primary" type="submit">
              ایجاد انبار
            </button>
          </form>
          <section className="warehouseCards">
            {ws.map((w) => (
              <article className="panel warehouseCard" key={w.id}>
                <div>
                  <small>{w.code}</small>
                  <h3>{w.name}</h3>
                  <p>{w.seller?.name || "انبار مرکزی"}</p>
                </div>
                <strong>
                  {(w.inventories_count || 0).toLocaleString("fa-IR")} ردیف
                  موجودی
                </strong>
                <div className="rowActions">
                  <button
                    type="button"
                    className="rowAction"
                    onClick={async () => {
                      await updateWarehouse(w.id, { is_active: !w.is_active });
                      await load();
                    }}
                  >
                    {w.is_active ? "غیرفعال کردن" : "فعال کردن"}
                  </button>
                  <button
                    type="button"
                    className="rowAction dangerAction"
                    onClick={async () => {
                      if (confirm("حذف انبار؟")) {
                        await deleteWarehouse(w.id);
                        await load();
                      }
                    }}
                  >
                    حذف
                  </button>
                </div>
              </article>
            ))}
          </section>
        </div>
      ) : null}
      {tab === "inventory" ? (
        <section className="panel inventoryTable">
          <div className="tr inventoryTr th">
            <span>کالا</span>
            <span>فروشنده</span>
            <span>انبار</span>
            <span>کل</span>
            <span>رزرو</span>
            <span>قابل فروش</span>
            <span>هشدار</span>
            <span>عملیات</span>
          </div>
          {stock.map((row) => {
            const available = row.quantity - row.reserved_quantity;
            return (
              <div
                className={`tr inventoryTr ${available <= row.low_stock_threshold ? "lowStockRow" : ""}`}
                key={row.id}
              >
                <span>
                  <b>
                    {row.offer.variant?.product?.name ||
                      row.offer.variant?.name ||
                      "—"}
                  </b>
                  <small>{row.offer.variant?.sku || "—"}</small>
                </span>
                <span>{row.offer.seller?.name || "—"}</span>
                <span>
                  {row.warehouse.name}
                  <small>{row.warehouse.code}</small>
                </span>
                <span>{row.quantity.toLocaleString("fa-IR")}</span>
                <span>{row.reserved_quantity.toLocaleString("fa-IR")}</span>
                <span>
                  <b>{available.toLocaleString("fa-IR")}</b>
                </span>
                <span>{row.low_stock_threshold.toLocaleString("fa-IR")}</span>
                <span>
                  <button
                    type="button"
                    className="rowAction"
                    onClick={() => void changeStock(row)}
                  >
                    اصلاح موجودی
                  </button>
                </span>
              </div>
            );
          })}
        </section>
      ) : null}
      {tab === "movements" ? (
        <section className="panel movementList">
          {moves.map((m) => (
            <div className="movementRow" key={m.id}>
              <span
                className={m.quantity_delta >= 0 ? "movementIn" : "movementOut"}
              >
                {m.quantity_delta >= 0 ? "+" : ""}
                {m.quantity_delta.toLocaleString("fa-IR")}
              </span>
              <div>
                <b>
                  {m.offer?.variant?.product?.name ||
                    m.offer?.variant?.name ||
                    "کالا"}
                </b>
                <small>
                  {m.warehouse?.name || "انبار"} · موجودی نهایی{" "}
                  {m.quantity_after.toLocaleString("fa-IR")}
                </small>
              </div>
              <div>
                <b>{m.reason || "اصلاح موجودی"}</b>
                <small>{new Date(m.created_at).toLocaleString("fa-IR")}</small>
              </div>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
