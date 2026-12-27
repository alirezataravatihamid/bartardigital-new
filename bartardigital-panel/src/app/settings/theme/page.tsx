"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { publicSettings, updateSettings } from "@/lib/api";

type Token = { key: string; label: string; type: "color" | "number" | "text" | "boolean" | "select"; group: string; suffix?: string; options?: Array<[string, string]>; fallback: string | number | boolean };
const tokens: Token[] = [
  { key: "theme.colors.primary", label: "آبی اصلی قالب", type: "color", group: "رنگ‌های برند", fallback: "#4377bf" },
  { key: "theme.colors.primary_hover", label: "آبی Hover", type: "color", group: "رنگ‌های برند", fallback: "#2867ad" },
  { key: "theme.colors.secondary", label: "نارنجی جستجو", type: "color", group: "رنگ‌های برند", fallback: "#f99b1c" },
  { key: "theme.colors.success", label: "سبز سبد خرید", type: "color", group: "رنگ‌های برند", fallback: "#28a745" },
  { key: "theme.colors.danger", label: "قرمز تخفیف", type: "color", group: "رنگ‌های برند", fallback: "#ed1c24" },
  { key: "theme.colors.warning", label: "هشدار", type: "color", group: "رنگ‌های برند", fallback: "#f99b1c" },
  { key: "theme.colors.info", label: "اطلاعات", type: "color", group: "رنگ‌های برند", fallback: "#00aae7" },
  { key: "theme.colors.special_sale", label: "فروش ویژه", type: "color", group: "رنگ‌های برند", fallback: "#ed1c24" },
  { key: "theme.colors.charcoal", label: "ذغالی قالب", type: "color", group: "سطوح و متن", fallback: "#363a3c" },
  { key: "theme.colors.text", label: "متن اصلی", type: "color", group: "سطوح و متن", fallback: "#363a3c" },
  { key: "theme.colors.muted", label: "متن کم‌رنگ", type: "color", group: "سطوح و متن", fallback: "#777777" },
  { key: "theme.colors.background", label: "پس‌زمینه سایت", type: "color", group: "سطوح و متن", fallback: "#f4f5f7" },
  { key: "theme.colors.surface", label: "پس‌زمینه کارت", type: "color", group: "سطوح و متن", fallback: "#ffffff" },
  { key: "theme.colors.border", label: "خطوط و کادر", type: "color", group: "سطوح و متن", fallback: "#e6e8ec" },
  { key: "theme.colors.header", label: "پس‌زمینه هدر", type: "color", group: "هدر و فوتر", fallback: "#ffffff" },
  { key: "theme.colors.footer", label: "پس‌زمینه فوتر", type: "color", group: "هدر و فوتر", fallback: "#363a3c" },
  { key: "theme.radius.card", label: "گردی کارت", type: "number", group: "ابعاد و فرم", suffix: "px", fallback: 15 },
  { key: "theme.radius.button", label: "گردی دکمه", type: "number", group: "ابعاد و فرم", suffix: "px", fallback: 8 },
  { key: "theme.radius.input", label: "گردی ورودی", type: "number", group: "ابعاد و فرم", suffix: "px", fallback: 8 },
  { key: "theme.layout.container", label: "عرض محتوای سایت", type: "number", group: "ابعاد و فرم", suffix: "px", fallback: 1240 },
  { key: "theme.layout.sidebar", label: "عرض سایدبار", type: "number", group: "ابعاد و فرم", suffix: "px", fallback: 286 },
  { key: "theme.shadow.card", label: "سایه کارت CSS", type: "text", group: "ابعاد و فرم", fallback: "0 4px 18px rgba(0,0,0,.08)" },
  { key: "theme.typography.font_family", label: "خانواده فونت", type: "text", group: "تایپوگرافی", fallback: "Tahoma, Segoe UI, Arial, sans-serif" },
  { key: "theme.typography.base_size", label: "اندازه پایه فونت", type: "number", group: "تایپوگرافی", suffix: "px", fallback: 14 },
  { key: "theme.loading.skeleton", label: "Skeleton سراسری", type: "boolean", group: "لودینگ و حرکت", fallback: true },
  { key: "theme.loading.route_bar", label: "نوار جابه‌جایی صفحات", type: "boolean", group: "لودینگ و حرکت", fallback: true },
  { key: "theme.home.hot_products_title", label: "عنوان محصولات داغ", type: "text", group: "صفحه اصلی", fallback: "محصولات داغ" },
  { key: "theme.home.special_title", label: "عنوان فروش ویژه", type: "text", group: "صفحه اصلی", fallback: "پیشنهادهای ویژه" },
  { key: "theme.home.show_blog", label: "نمایش وبلاگ در خانه", type: "boolean", group: "صفحه اصلی", fallback: true },
];

export default function ThemeSettingsPage() {
  const [values, setValues] = useState<Record<string, string | number | boolean>>(Object.fromEntries(tokens.map((token) => [token.key, token.fallback])));
  const [activeGroup, setActiveGroup] = useState(tokens[0].group);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const groups = useMemo(() => Array.from(new Set(tokens.map((token) => token.group))), []);

  useEffect(() => { void publicSettings().then((settings) => setValues((current) => ({ ...current, ...Object.fromEntries(tokens.map((token) => { const candidate = settings[token.key]; return [token.key, typeof candidate === "string" || typeof candidate === "number" || typeof candidate === "boolean" ? candidate : token.fallback]; })) }))).catch(() => setMessage("تنظیمات API دریافت نشد؛ مقادیر قالب نمایش داده می‌شود.")); }, []);
  const set = (key: string, value: string | number | boolean) => setValues((current) => ({ ...current, [key]: value }));
  async function save() { setSaving(true); try { await updateSettings(tokens.map((token) => ({ key: token.key, value: values[token.key] }))); setMessage("تمام توکن‌های طراحی ذخیره شدند؛ سایت و پنل در بارگذاری بعدی آن‌ها را می‌خوانند."); } catch (error) { setMessage(error instanceof Error ? error.message : "ذخیره انجام نشد."); } finally { setSaving(false); } }
  function resetGroup() { const groupTokens = tokens.filter((token) => token.group === activeGroup); setValues((current) => ({ ...current, ...Object.fromEntries(groupTokens.map((token) => [token.key, token.fallback])) })); }

  const previewStyle = {
    "--preview-primary": values["theme.colors.primary"], "--preview-secondary": values["theme.colors.secondary"], "--preview-success": values["theme.colors.success"], "--preview-danger": values["theme.colors.danger"], "--preview-text": values["theme.colors.text"], "--preview-bg": values["theme.colors.background"], "--preview-surface": values["theme.colors.surface"], "--preview-border": values["theme.colors.border"], "--preview-card-radius": `${values["theme.radius.card"]}px`, "--preview-button-radius": `${values["theme.radius.button"]}px`,
  } as CSSProperties;

  return <div className="page themeControlPage">
    <div className="pageHead"><div><small>تنظیمات طراحی</small><h1>کنترل کامل طراحی سایت</h1><p>تمام رنگ‌های قالب HTML، سطوح، فونت، شعاع، عرض، لودینگ و بخش‌های اصلی از پنل قابل کنترل است.</p></div><div className="pageActions"><button type="button" className="secondary" onClick={resetGroup}>بازنشانی این بخش</button><button type="button" className="primary" onClick={() => void save()} disabled={saving}>{saving ? "در حال ذخیره…" : "ذخیره همه تنظیمات"}</button></div></div>
    {message ? <button type="button" className="inlineNotice" onClick={() => setMessage("")}>{message}</button> : null}
    <div className="themeStudio"><aside>{groups.map((group) => <button type="button" className={activeGroup === group ? "active" : ""} key={group} onClick={() => setActiveGroup(group)}><i className={activeGroup === group ? "tabDot active" : "tabDot"} aria-hidden="true" />{group}<small>{tokens.filter((token) => token.group === group).length.toLocaleString("fa-IR")} گزینه</small></button>)}</aside><main><section className="panel tokenPanel"><header><small>تنظیمات طراحی</small><h2>{activeGroup}</h2><p>مقادیر این بخش به CSS Variables سایت متصل هستند.</p></header><div className="tokenGrid">{tokens.filter((token) => token.group === activeGroup).map((token) => <label className={`tokenField ${token.type}`} key={token.key}><span><b>{token.label}</b><small dir="ltr">{token.key}</small></span>{token.type === "color" ? <span className="colorInput"><input type="color" value={String(values[token.key])} onChange={(event) => set(token.key, event.target.value)} /><input dir="ltr" value={String(values[token.key])} onChange={(event) => set(token.key, event.target.value)} /></span> : token.type === "boolean" ? <input className="toggleInput" type="checkbox" checked={Boolean(values[token.key])} onChange={(event) => set(token.key, event.target.checked)} /> : token.type === "number" ? <span className="numberToken"><input type="number" value={Number(values[token.key])} onChange={(event) => set(token.key, Number(event.target.value))} /><i>{token.suffix}</i></span> : token.type === "select" ? <select value={String(values[token.key])} onChange={(event) => set(token.key, event.target.value)}>{token.options?.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select> : <input dir={token.key.includes("shadow") || token.key.includes("font") ? "ltr" : "rtl"} value={String(values[token.key])} onChange={(event) => set(token.key, event.target.value)} />}</label>)}</div></section><section className="themeLivePreview" style={previewStyle}><header><b>برتر دیجیتال</b><div className="fakeSearch">جستجو در محصولات… <i>جستجو</i></div><button>ورود</button><button className="green">سبد خرید</button></header><nav>دسته‌بندی کالاها　 موبایل　 لپ‌تاپ　 ساعت هوشمند　 پیشنهاد ویژه</nav><div className="previewContent"><div className="previewHot"><h3>{String(values["theme.home.hot_products_title"])}</h3><div>{[1,2,3,4].map((item) => <article key={item}><i /><b>گوشی موبایل برتر دیجیتال</b><small>۱۲,۵۰۰,۰۰۰ تومان</small><button>افزودن به سبد</button></article>)}</div></div><div className="previewSkeleton"><i /><i /><i /></div></div></section></main></div>
  </div>;
}
