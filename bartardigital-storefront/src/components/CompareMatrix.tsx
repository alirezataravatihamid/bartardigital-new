"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import type { Product } from "@/types/api";
import { toman } from "@/lib/format";
import { SmartImage } from "./SmartImage";
import { Icon } from "./Icon";

const KEY = "bd_compare_products";
const text = (value: unknown) => Array.isArray(value) ? value.join("، ") : value == null || value === "" ? "—" : String(value);

export function CompareMatrix({ initialProducts }: { initialProducts: Product[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const specKeys = useMemo(() => {
    const keys = Array.from(new Set(products.flatMap((product) => Object.keys(product.specifications || {}))));
    return keys.filter((key) => !differencesOnly || new Set(products.map((product) => text(product.specifications?.[key]))).size > 1);
  }, [products, differencesOnly]);

  const bestPrice = Math.min(...products.map((p) => Number(p.price || Number.MAX_SAFE_INTEGER)));
  const bestRating = Math.max(...products.map((p) => Number(p.rating_average || 0)));

  function remove(id: string) {
    const next = products.filter((product) => product.id !== id);
    setProducts(next);
    localStorage.setItem(KEY, JSON.stringify(next.map((product) => product.id)));
    dispatchEvent(new CustomEvent("bd-compare-change"));
    const path = next.length >= 2 ? `/compare/${encodeURIComponent(next.map((product) => product.id).join(","))}` : "/compare";
    window.history.replaceState(null, "", path);
  }

  return <div className="compareExperienceV10">
    <header className="compareToolbarV10"><div><small>مرکز مقایسه</small><h1>مقایسه حرفه‌ای کالاها</h1><p>تفاوت‌های مهم، قیمت، امتیاز، موجودی و مشخصات فنی را در یک نگاه ببینید.</p></div><div><label><input type="checkbox" checked={differencesOnly} onChange={(event) => setDifferencesOnly(event.target.checked)}/><span>فقط تفاوت‌ها</span></label><Link href="/products"><Icon name="plus"/> افزودن کالا</Link></div></header>

    <div className="compareHeroGridV10" style={{ "--compare-count": products.length } as CSSProperties}>
      <div className="compareLabelCell"><span>کالاهای انتخابی</span><small>حداکثر ۴ کالا</small></div>
      {products.map((product) => <article key={product.id} className="compareHeroCardV10"><button type="button" onClick={() => remove(product.id)} aria-label={`حذف ${product.name}`}><Icon name="close"/></button><Link href={`/product/${product.slug}`}><SmartImage src={product.thumbnail_path} alt={product.name}/><span>{product.brand?.name || "برتر دیجیتال"}</span><h2>{product.name}</h2></Link><div className="compareHeroStats"><b className={Number(product.price || 0) === bestPrice ? "best" : ""}>{product.price ? toman(product.price) : "ناموجود"}</b><span className={Number(product.rating_average || 0) === bestRating ? "best" : ""}><Icon name="star"/> {Number(product.rating_average || 0).toLocaleString("fa-IR", {maximumFractionDigits:1})}</span><span className={product.stock ? "stock" : "off"}>{product.stock ? "موجود" : "ناموجود"}</span></div></article>)}
    </div>

    <section className="compareMatrixV10" style={{ "--compare-count": products.length } as CSSProperties}>
      <div className="compareGroupTitleV10">خلاصه خرید</div>
      <div className="compareDataRowV10"><b>قیمت فعلی</b>{products.map((p) => <span className={Number(p.price || 0) === bestPrice ? "best" : ""} key={p.id}>{p.price ? toman(p.price) : "ناموجود"}</span>)}</div>
      <div className="compareDataRowV10"><b>امتیاز کاربران</b>{products.map((p) => <span className={Number(p.rating_average || 0) === bestRating ? "best" : ""} key={p.id}><Icon name="star"/> {Number(p.rating_average || 0).toLocaleString("fa-IR", {maximumFractionDigits:1})}<small>{(p.reviews_count || 0).toLocaleString("fa-IR")} دیدگاه</small></span>)}</div>
      <div className="compareDataRowV10"><b>فروشندگان</b>{products.map((p) => <span key={p.id}>{(p.seller_count || 0).toLocaleString("fa-IR")} فروشنده</span>)}</div>
      <div className="compareDataRowV10"><b>موجودی</b>{products.map((p) => <span key={p.id} className={p.stock ? "stock" : "off"}>{p.stock ? `${p.stock.toLocaleString("fa-IR")} عدد` : "ناموجود"}</span>)}</div>

      <div className="compareGroupTitleV10">مشخصات فنی</div>
      {specKeys.map((key) => {
        const values = products.map((p) => text(p.specifications?.[key]));
        const different = new Set(values).size > 1;
        return <div className={`compareDataRowV10 ${different ? "different" : ""}`} key={key}><b>{key}{different ? <em>متفاوت</em> : null}</b>{values.map((value,index) => <span key={`${products[index]?.id}-${key}`}>{value}</span>)}</div>;
      })}
    </section>
  </div>;
}
