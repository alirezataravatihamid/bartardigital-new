"use client";

import { FormEvent, useEffect, useState } from "react";
import { adminProducts, settingsGroup, updateSettings, type ProductRow } from "@/lib/api";

type ExpressLocation = { province: string; cities: string[] };

function parseLocations(value: unknown): ExpressLocation[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const item = row as { province?: unknown; cities?: unknown };
    const province = String(item.province || "").trim();
    const cities = Array.isArray(item.cities) ? item.cities.map(String).map((city) => city.trim()).filter(Boolean) : [];
    return province && cities.length ? [{ province, cities }] : [];
  });
}

function locationsToText(rows: ExpressLocation[]) {
  return rows.map((row) => `${row.province} | ${row.cities.join("، ")}`).join("\n");
}

function textToLocations(value: string): ExpressLocation[] {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).flatMap((line) => {
    const [provinceRaw, citiesRaw = ""] = line.split("|");
    const province = provinceRaw.trim();
    const cities = citiesRaw.split(/[،,]/).map((city) => city.trim()).filter(Boolean);
    return province && cities.length ? [{ province, cities }] : [];
  });
}

export function Express3hSettings() {
  const [enabled, setEnabled] = useState(true);
  const [title, setTitle] = useState("ارسال ۳ ساعته");
  const [subtitle, setSubtitle] = useState("کالاهای آماده ارسال سریع در شهر شما");
  const [maxItems, setMaxItems] = useState(10);
  const [locationsText, setLocationsText] = useState("آذربایجان شرقی | تبریز");
  const [selected, setSelected] = useState<ProductRow[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void settingsGroup("delivery").then(async (data) => {
      setEnabled(Boolean(data["delivery.express3h.enabled"] ?? true));
      setTitle(String(data["delivery.express3h.title"] || "ارسال ۳ ساعته"));
      setSubtitle(String(data["delivery.express3h.subtitle"] || "کالاهای آماده ارسال سریع در شهر شما"));
      setMaxItems(Number(data["delivery.express3h.max_items"] || 10));
      const locations = parseLocations(data["delivery.express3h.locations"]);
      if (locations.length) setLocationsText(locationsToText(locations));
      const ids = Array.isArray(data["delivery.express3h.product_ids"]) ? data["delivery.express3h.product_ids"].map(String).filter(Boolean) : [];
      if (ids.length) {
        const response = await adminProducts({ ids: ids.join(","), per_page: 100 });
        const order = new Map(ids.map((id, index) => [id, index]));
        setSelected((response.data || []).sort((a,b) => (order.get(a.id) ?? 9999) - (order.get(b.id) ?? 9999)));
      }
    }).catch((error) => setMessage(error instanceof Error ? error.message : "تنظیمات ارسال ۳ ساعته دریافت نشد."));
  }, []);

  async function searchProducts() {
    const value = query.trim();
    if (value.length < 2) { setResults([]); return; }
    setBusy(true);
    try {
      const response = await adminProducts({ q: value, per_page: 16 });
      setResults(response.data || []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "جست‌وجوی کالا انجام نشد.");
    } finally { setBusy(false); }
  }

  function addProduct(product: ProductRow) {
    setSelected((rows) => rows.some((row) => row.id === product.id) ? rows : [...rows, product]);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const locations = textToLocations(locationsText);
    if (enabled && locations.length === 0) {
      setMessage("حداقل یک استان و شهر برای ارسال ۳ ساعته تعریف کنید.");
      return;
    }
    setBusy(true);
    try {
      await updateSettings([
        { key: "delivery.express3h.enabled", value: enabled },
        { key: "delivery.express3h.title", value: title.trim() || "ارسال ۳ ساعته" },
        { key: "delivery.express3h.subtitle", value: subtitle.trim() },
        { key: "delivery.express3h.max_items", value: Math.min(16, Math.max(4, maxItems || 10)) },
        { key: "delivery.express3h.locations", value: locations },
        { key: "delivery.express3h.product_ids", value: selected.map((row) => row.id) },
      ]);
      setMessage("تنظیمات ارسال ۳ ساعته ذخیره شد. تغییر شهر در فروشگاه بلافاصله این بخش را به‌روزرسانی می‌کند.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ذخیره تنظیمات انجام نشد.");
    } finally { setBusy(false); }
  }

  return <form className="editorSection express3hAdmin" onSubmit={save}>
    <header><div><small>ارسال سریع</small><h2>ارسال ۳ ساعته در صفحه اصلی</h2><p>فقط زمانی نمایش داده می‌شود که شهر انتخاب‌شده کاربر داخل محدوده‌های زیر باشد.</p></div><label className="switchRow"><input type="checkbox" checked={enabled} onChange={(event)=>setEnabled(event.target.checked)}/><span><b>فعال</b><small>نمایش بخش برای شهرهای مجاز</small></span></label></header>
    {message ? <button className="inlineNotice" type="button" onClick={()=>setMessage("")}>{message}</button> : null}
    <div className="formGrid two"><label>عنوان بخش<input value={title} onChange={(event)=>setTitle(event.target.value)}/></label><label>توضیح کوتاه<input value={subtitle} onChange={(event)=>setSubtitle(event.target.value)}/></label><label>تعداد کالا<input type="number" min="4" max="16" value={maxItems} onChange={(event)=>setMaxItems(Number(event.target.value))}/></label></div>
    <label className="expressLocationEditor">استان و شهرهای مجاز<textarea rows={6} dir="rtl" value={locationsText} onChange={(event)=>setLocationsText(event.target.value)} placeholder={'آذربایجان شرقی | تبریز، سهند\nتهران | تهران، ری'}/><small>هر خط: نام استان | شهرها با ویرگول. مثال: «آذربایجان شرقی | تبریز»</small></label>
    <section className="expressProductPicker"><div className="sectionTitleRow"><div><small>کالاهای قابل ارسال</small><h3>کالاهای بخش ارسال سریع</h3><p>اگر هیچ کالایی انتخاب نکنید، سیستم از کالاهای موجود و ویژه به‌صورت خودکار استفاده می‌کند.</p></div></div><div className="expressSearch"><input value={query} onChange={(event)=>setQuery(event.target.value)} onKeyDown={(event)=>{if(event.key==="Enter"){event.preventDefault();void searchProducts()}}} placeholder="نام یا SKU محصول را جست‌وجو کنید"/><button type="button" className="secondary" onClick={()=>void searchProducts()} disabled={busy}>{busy?"در حال جست‌وجو…":"جست‌وجو"}</button></div>{results.length?<div className="expressSearchResults">{results.map((row)=><button type="button" key={row.id} onClick={()=>addProduct(row)}><span><b>{row.name}</b><small>{row.sku||row.slug}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>)}</div>:null}<div className="expressSelectedProducts">{selected.map((row)=><article key={row.id}><span><b>{row.name}</b><small>{row.sku||row.slug}</small></span><button type="button" aria-label={`حذف ${row.name}`} onClick={()=>setSelected((items)=>items.filter((item)=>item.id!==row.id))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></article>)}</div></section>
    <button className="primary" disabled={busy}>ذخیره تنظیمات ارسال ۳ ساعته</button>
  </form>;
}
