"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RichEditor } from "@/components/RichEditor";
import { MediaLibraryInline } from "@/components/MediaLibraryInline";
import { MoneyInput } from "@/components/MoneyInput";
import { PersianDateTimePicker } from "@/components/PersianDateTimePicker";
import { PairListEditor, ProductRelationPicker, StringListEditor } from "@/components/StructuredEditors";
import { SeoPanel, type SeoFormValue } from "@/components/SeoPanel";
import { Icon } from "@/components/Icon";
import {
  ApiValidationError,
  adminProduct,
  catalogOptions,
  createProduct,
  dalgaProductPreview,
  shippingMethods,
  type DalgaProductPreview,
  type ProductInput,
  type ProductSeoInput,
  type ProductVariantInput,
  type ShippingRow,
  type WarrantyRow,
  updateProduct,
  warranties,
} from "@/lib/api";

type Tab = "identity" | "content" | "media" | "variations" | "warranty" | "inventory" | "shipping" | "linked" | "marketplace" | "advanced" | "seo";
type AttributeGroup = { name: string; values: string[] };
interface VariantDraft extends ProductVariantInput { localKey: string; }
interface WarrantyDraft { warranty_id: string; pricing_type?: "fixed" | "percent" | null; amount?: number | null; max_amount?: number | null; is_default?: boolean; position?: number; }
interface Draft {
  category_id: string; brand_id: string; name: string; slug: string; sku: string; pricing_reference: string; auto_pricing_enabled: boolean; buy_price: number | null; min_profit: number | null; product_type: "simple" | "variable" | "virtual" | "downloadable";
  short_description: string; description: string; expert_review: string; highlights_text: string; faq_text: string; custom_tabs_text: string; video_urls_text: string; authenticity: string; return_policy: string;
  thumbnail_path: string; gallery: string[]; specifications_text: string; purchase_note: string; badge_text: string; catalog_visibility: "visible" | "catalog" | "search" | "hidden"; catalog_order: number; status: "draft" | "published" | "archived";
  is_featured: boolean; allow_reviews: boolean; is_virtual: boolean; is_downloadable: boolean; published_at: string; sale_starts_at: string; sale_ends_at: string; sale_countdown_enabled: boolean;
  dimensions: { length?: number | null; width?: number | null; height?: number | null };
  commerce_options: { sold_individually?: boolean; purchase_limit?: number | null; min_quantity?: number; max_quantity?: number | null; backorders?: "no" | "notify" | "yes" };
  shipping_options: { shipping_class?: string; free_shipping?: boolean; handling_time?: number | null; allowed_method_ids?: string[] };
  tax_options: { taxable?: boolean; tax_class?: string; tax_status?: "taxable" | "shipping" | "none" };
  linked_products: { upsells?: string[]; cross_sells?: string[]; grouped?: string[] };
  search_keywords_text: string; attribute_groups: AttributeGroup[]; variants: VariantDraft[]; warranties: WarrantyDraft[]; seo: ProductSeoInput;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const blankVariant = (): VariantDraft => ({ localKey: uid(), name: "نسخه اصلی", sku: "", image_path: null, price: 0, compare_at_price: null, stock: 0, low_stock_threshold: 2, warranty: "", weight_grams: null, attributes: {} });
const blankDraft = (): Draft => ({
  category_id: "", brand_id: "", name: "", slug: "", sku: "", pricing_reference: "", auto_pricing_enabled: false, buy_price: null, min_profit: null, product_type: "simple", short_description: "", description: "", expert_review: "", highlights_text: "", faq_text: "", custom_tabs_text: "", video_urls_text: "", authenticity: "original", return_policy: "۷ روز ضمانت بازگشت طبق شرایط فروشگاه", thumbnail_path: "", gallery: [], specifications_text: "", purchase_note: "", badge_text: "", catalog_visibility: "visible", catalog_order: 0, status: "draft", is_featured: false, allow_reviews: true, is_virtual: false, is_downloadable: false, published_at: "", sale_starts_at: "", sale_ends_at: "", sale_countdown_enabled: false, dimensions: {}, commerce_options: { sold_individually: false, min_quantity: 1, backorders: "no" }, shipping_options: { free_shipping: false, allowed_method_ids: [] }, tax_options: { taxable: false, tax_status: "none" }, linked_products: {}, search_keywords_text: "", attribute_groups: [], variants: [blankVariant()], warranties: [], seo: { robots_index: true, robots_follow: true, schema_type: "Product", sitemap_priority: .8, sitemap_changefreq: "weekly" },
});
const parsePairs = (text: string) => Object.fromEntries(text.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => { const delimiter = line.includes(":") ? ":" : "="; const [key, ...rest] = line.split(delimiter); return [key.trim(), rest.join(delimiter).trim()]; }).filter(([key, value]) => key && value));
const pairsText = (value?: Record<string, unknown>) => Object.entries(value || {}).map(([key, item]) => `${key}: ${String(item)}`).join("\n");
const localDate = (value?: string | null) => value ? value.slice(0, 16) : "";
const faqText = (value?: Array<{ question?: string; answer?: string }>) => (value || []).map((row) => `${row.question || ""}|${row.answer || ""}`).join("\n");
const tabsText = (value?: Array<{ title?: string; content?: string }>) => (value || []).map((row) => `${row.title || ""}|${row.content || ""}`).join("\n");
const parsePipeRows = (value: string, left: string, right: string): Array<Record<string, string>> => value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => { const [a, ...rest] = line.split("|"); return { [left]: a.trim(), [right]: rest.join("|").trim() }; }).filter((row) => Boolean(row[left]) && Boolean(row[right]));
const cartesian = (groups: AttributeGroup[]): Array<Record<string, string>> => groups.reduce<Array<Record<string, string>>>((rows, group) => rows.flatMap((row) => group.values.filter(Boolean).map((value) => ({ ...row, [group.name.trim()]: value.trim() }))), [{}]).filter((row) => Object.keys(row).length);
const variantKey = (attrs: Record<string, string>) => Object.entries(attrs).sort().map(([k, v]) => `${k}:${v}`).join("|");
const slugify = (value: string) => value.trim().toLowerCase().replace(/[ي]/g,"ی").replace(/[ك]/g,"ک").replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-+|-+$/g,"");
const skuPart = (value: string) => value.normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 12).toUpperCase();

function copyDraft(source: Draft): Draft {
  const defaults = blankDraft();
  const name = `کپی ${source.name}`.slice(0, 250);
  return {
    ...source,
    name,
    slug: "",
    sku: "",
    pricing_reference: defaults.pricing_reference,
    auto_pricing_enabled: defaults.auto_pricing_enabled,
    buy_price: defaults.buy_price,
    min_profit: defaults.min_profit,
    status: defaults.status,
    is_featured: false,
    published_at: defaults.published_at,
    sale_starts_at: defaults.sale_starts_at,
    sale_ends_at: defaults.sale_ends_at,
    sale_countdown_enabled: defaults.sale_countdown_enabled,
    seo: defaults.seo,
    variants: source.variants.map((variant) => ({
      ...blankVariant(),
      name: variant.name,
      attributes: variant.attributes,
      image_path: variant.image_path,
      weight_grams: variant.weight_grams,
      price: variant.price,
      warranty: variant.warranty,
    })),
  };
}

export function ProductForm({ productId, copyFrom }: { productId?: string; copyFrom?: string }) {
  const sourceId = productId ?? copyFrom;
  const router = useRouter();
  const [form, setForm] = useState<Draft>(blankDraft());
  const [options, setOptions] = useState<{ categories: Array<{ id: string; name: string }>; brands: Array<{ id: string; name: string }> }>({ categories: [], brands: [] });
  const [warrantyRows, setWarrantyRows] = useState<WarrantyRow[]>([]);
  const [shippingRows, setShippingRows] = useState<ShippingRow[]>([]);
  const [tab, setTab] = useState<Tab>("identity");
  const [loading, setLoading] = useState(Boolean(sourceId));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [dirty, setDirty] = useState(false);
  const [variantMediaIndex, setVariantMediaIndex] = useState<number | null>(null);
  const [slugManual, setSlugManual] = useState(Boolean(productId));
  const [dalgaRef, setDalgaRef] = useState("");
  const [dalgaCategory, setDalgaCategory] = useState("");
  const [dalgaBusy, setDalgaBusy] = useState(false);
  const [dalgaResult, setDalgaResult] = useState<DalgaProductPreview|null>(null);

  useEffect(() => {
    void Promise.all([catalogOptions(), warranties(), shippingMethods()]).then(([catalog, ws, shipping]) => { setOptions(catalog); setWarrantyRows(ws); setShippingRows(shipping); }).catch((error) => setMessage(error instanceof Error ? error.message : "دریافت اطلاعات فرم انجام نشد."));
    if (!sourceId) return;
    let active = true;
    void adminProduct(sourceId).then((row) => {
      if (!active) return;
      const derived = new Map<string, Set<string>>();
      (row.variants || []).forEach((variant) => Object.entries(variant.attributes || {}).forEach(([key, value]) => { if (!derived.has(key)) derived.set(key, new Set()); derived.get(key)!.add(String(value)); }));
      Object.entries(row.attributes || {}).forEach(([key, raw]) => { const values = Array.isArray(raw) ? raw.map(String) : String(raw ?? "").split(/[،,|]/).map((v) => v.trim()).filter(Boolean); if (!derived.has(key)) derived.set(key, new Set()); values.forEach((v) => derived.get(key)!.add(v)); });
      const loaded: Draft = {
        ...blankDraft(), category_id: row.category?.id || "", brand_id: row.brand?.id || "", name: row.name, slug: row.slug || "", sku: row.sku || "", pricing_reference: row.pricing_reference || "", auto_pricing_enabled: Boolean(row.auto_pricing_enabled), buy_price: row.buy_price ?? null, min_profit: row.min_profit ?? null, product_type: (row.product_type as Draft["product_type"]) || "simple", short_description: row.short_description || "", description: row.description || "", expert_review: row.expert_review || "", highlights_text: (row.highlights || []).join("\n"), faq_text: faqText(row.faq), custom_tabs_text: tabsText(row.custom_tabs), video_urls_text: (row.video_urls || []).join("\n"), authenticity: row.authenticity || "original", return_policy: row.return_policy || "", thumbnail_path: row.thumbnail_path || "", gallery: row.gallery || [], specifications_text: pairsText(row.specifications), purchase_note: row.purchase_note || "", badge_text: row.badge_text || "", catalog_visibility: (row.catalog_visibility as Draft["catalog_visibility"]) || "visible", catalog_order: row.catalog_order || 0, status: row.status === "published" || row.status === "archived" ? row.status : "draft", is_featured: Boolean(row.is_featured), allow_reviews: row.allow_reviews !== false, is_virtual: Boolean(row.is_virtual), is_downloadable: Boolean(row.is_downloadable), published_at: localDate(row.published_at), sale_starts_at: localDate(row.sale_starts_at), sale_ends_at: localDate(row.sale_ends_at), sale_countdown_enabled: Boolean(row.sale_countdown_enabled), dimensions: row.dimensions || {}, commerce_options: { ...blankDraft().commerce_options, ...(row.commerce_options || {}) }, shipping_options: { ...blankDraft().shipping_options, ...(row.shipping_options || {}) }, tax_options: { ...blankDraft().tax_options, ...(row.tax_options || {}) }, linked_products: (row.linked_products && !Array.isArray(row.linked_products) ? row.linked_products : {}) as Draft["linked_products"], search_keywords_text: (row.search_keywords || []).join("، "), attribute_groups: Array.from(derived.entries()).map(([name, values]) => ({ name, values: Array.from(values) })), variants: row.variants?.length ? row.variants.map((variant) => ({ localKey: variant.id || uid(), id: variant.id, name: variant.name, sku: variant.sku, attributes: variant.attributes || {}, image_path: variant.image_path || null, weight_grams: variant.weight_grams, price: variant.offers?.[0]?.price || 0, compare_at_price: variant.offers?.[0]?.compare_at_price || null, warranty: variant.offers?.[0]?.warranty || "", stock: variant.offers?.[0]?.stock || 0, low_stock_threshold: variant.offers?.[0]?.low_stock_threshold || 0, seller_id: variant.offers?.[0]?.seller?.id })) : [blankVariant()], warranties: (row.warranties || []).map((w, index) => ({ warranty_id: w.id, pricing_type: w.pricing_type, amount: w.amount, max_amount: w.max_amount, is_default: w.is_default, position: index })), seo: row.seo || blankDraft().seo,
      };
      setForm(copyFrom ? copyDraft(loaded) : loaded);
    }).catch((error) => {
      if (active) setMessage(error instanceof Error ? error.message : "محصول دریافت نشد.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [sourceId, copyFrom]);

  useEffect(() => { const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [dirty]);
  const patch = <K extends keyof Draft>(key: K, value: Draft[K]) => { setForm((current) => ({ ...current, [key]: value })); setDirty(true); if (fieldErrors[key]) setFieldErrors((current) => ({ ...current, [key]: [] })); };
  const updateName = (name: string) => { setForm((current) => ({ ...current, name, ...(!slugManual ? { slug: slugify(name) } : {}) })); setDirty(true); if (fieldErrors.name) setFieldErrors((current) => ({ ...current, name: [] })); };
  const resetSlug = () => { setSlugManual(false); patch("slug", slugify(form.name)); };
  const fetchDalga = async () => { if (!dalgaRef.trim() || !dalgaCategory.trim()) { setMessage("شناسه محصول و کلید دسته Dalga را وارد کنید."); return; } setDalgaBusy(true); setDalgaResult(null); try { const result=await dalgaProductPreview({reference:dalgaRef.trim(),category:dalgaCategory.trim()}); setDalgaResult(result); setMessage("اطلاعات Dalga دریافت شد؛ قبل از اعمال بررسی کنید."); } catch(error) { setMessage(error instanceof Error?error.message:"دریافت اطلاعات Dalga انجام نشد."); } finally { setDalgaBusy(false); } };
  const applyDalga = () => {
    if (!dalgaResult) return;
    const specText = dalgaResult.specifications && !Array.isArray(dalgaResult.specifications)
      ? Object.entries(dalgaResult.specifications).map(([key,value]) => `${key}: ${Array.isArray(value) ? value.join("، ") : String(value ?? "")}`).join("\n")
      : "";
    const matchedBrand = dalgaResult.brand ? options.brands.find((b)=>b.name.trim().toLocaleLowerCase("fa-IR")===String(dalgaResult.brand).trim().toLocaleLowerCase("fa-IR")) : undefined;
    setForm(current => ({
      ...current,
      name: current.name || dalgaResult.name || "",
      slug: current.slug || slugify(dalgaResult.name || ""),
      sku: current.sku || dalgaResult.sku || "",
      brand_id: current.brand_id || matchedBrand?.id || "",
      short_description: current.short_description || dalgaResult.description || "",
      specifications_text: current.specifications_text || specText,
      pricing_reference: dalgaRef.trim(), buy_price: dalgaResult.buy_price ?? current.buy_price, auto_pricing_enabled: true,
      thumbnail_path: current.thumbnail_path || dalgaResult.image || dalgaResult.gallery?.[0] || "",
      gallery: current.gallery.length ? current.gallery : (dalgaResult.gallery || []),
      variants: current.variants.map((v,i)=>i===0?{...v,price:dalgaResult.sell_price ?? v.price,sku:v.sku||dalgaResult.sku||v.sku}:v),
    }));
    setDirty(true); setMessage("نام، شناسه، برند قابل‌تشخیص، مشخصات، تصویر و قیمت‌های Dalga روی فرم اعمال شد.");
  };
  const patchVariant = (index: number, changes: Partial<VariantDraft>) => { setForm((current) => ({ ...current, variants: current.variants.map((row, i) => i === index ? { ...row, ...changes } : row) })); setDirty(true); };
  const errorFor = (key: string) => fieldErrors[key]?.[0] || "";
  const invalid = (key: string) => errorFor(key) ? "is-invalid" : "";
  const discount = useMemo(() => { const first = form.variants[0]; return first?.compare_at_price && first.compare_at_price > first.price ? Math.round((1 - first.price / first.compare_at_price) * 100) : 0; }, [form.variants]);

  function generateVariations() {
    const clean = form.attribute_groups.map((g) => ({ name: g.name.trim(), values: g.values.map((v) => v.trim()).filter(Boolean) })).filter((g) => g.name && g.values.length);
    if (!clean.length) { setMessage("حداقل یک ویژگی و یک مقدار برای تولید تنوع تعریف کنید."); return; }
    const existing = new Map(form.variants.map((v) => [variantKey(v.attributes || {}), v]));
    const generated = cartesian(clean).map((attrs, index) => {
      const old = existing.get(variantKey(attrs));
      const name = Object.values(attrs).join(" / ");
      const suffix = Object.values(attrs).map(skuPart).filter(Boolean).join("-");
      return old ? { ...old, name, attributes: attrs } : { ...blankVariant(), name, attributes: attrs, sku: [form.sku || "VAR", suffix || String(index + 1)].filter(Boolean).join("-") };
    });
    patch("attribute_groups", clean); patch("variants", generated); patch("product_type", "variable"); setTab("variations");
  }

  async function save(event?: FormEvent, nextStatus?: Draft["status"]) {
    event?.preventDefault(); setFieldErrors({});
    const localErrors: Record<string, string[]> = {};
    if (!form.name.trim()) localErrors.name = ["نام محصول الزامی است."];
    if (!form.category_id) localErrors.category_id = ["دسته‌بندی محصول الزامی است."];
    if (!form.variants.length) localErrors.variants = ["حداقل یک نسخه محصول لازم است."];
    form.variants.forEach((variant, index) => { if (!variant.sku.trim()) localErrors[`variants.${index}.sku`] = ["SKU نسخه الزامی است."]; if (variant.price < 0) localErrors[`variants.${index}.price`] = ["قیمت نمی‌تواند منفی باشد."]; });
    if (Object.keys(localErrors).length) { setFieldErrors(localErrors); setMessage("فیلدهای مشخص‌شده را اصلاح کنید."); setTab(localErrors.name || localErrors.category_id ? "identity" : "variations"); return; }
    setBusy(true); setMessage("");
    try {
      const payload: ProductInput = {
        category_id: form.category_id, brand_id: form.brand_id || undefined, name: form.name.trim(), slug: form.slug.trim() || undefined, sku: form.sku.trim() || undefined, pricing_reference: form.pricing_reference || null, auto_pricing_enabled: form.auto_pricing_enabled, buy_price: form.buy_price, min_profit: form.min_profit, product_type: form.product_type,
        short_description: form.short_description, description: form.description, expert_review: form.expert_review, highlights: form.highlights_text.split("\n").map((v) => v.trim()).filter(Boolean), faq: parsePipeRows(form.faq_text, "question", "answer") as Array<{ question?: string; answer?: string }>, custom_tabs: parsePipeRows(form.custom_tabs_text, "title", "content") as Array<{ title?: string; content?: string }>, video_urls: form.video_urls_text.split("\n").map((v) => v.trim()).filter(Boolean), authenticity: form.authenticity, return_policy: form.return_policy,
        thumbnail_path: form.thumbnail_path || undefined, gallery: form.gallery, specifications: parsePairs(form.specifications_text), attributes: Object.fromEntries(form.attribute_groups.filter((g) => g.name.trim()).map((g) => [g.name.trim(), g.values.map((v) => v.trim()).filter(Boolean)])), dimensions: form.dimensions, purchase_note: form.purchase_note, badge_text: form.badge_text, catalog_visibility: form.catalog_visibility, catalog_order: form.catalog_order, commerce_options: form.commerce_options, shipping_options: form.shipping_options, tax_options: form.tax_options, linked_products: form.linked_products, search_keywords: form.search_keywords_text.split(/[،,\n]/).map((v) => v.trim()).filter(Boolean),
        sale_starts_at: form.sale_starts_at || null, sale_ends_at: form.sale_ends_at || null, sale_countdown_enabled: form.sale_countdown_enabled, is_featured: form.is_featured, allow_reviews: form.allow_reviews, is_virtual: form.is_virtual, is_downloadable: form.is_downloadable, status: nextStatus || form.status, published_at: form.published_at || null,
        variants: form.variants.map(({ localKey: _localKey, ...variant }) => ({ ...variant, attributes: variant.attributes || {} })), warranties: form.warranties.map((w, index) => ({ ...w, position: index })), seo: form.seo,
      };
      const result = productId ? await updateProduct(productId, payload) : await createProduct(payload);
      setDirty(false); setMessage("محصول با موفقیت ذخیره شد."); if (!productId) router.replace(`/products/${result.data.id}/edit`);
    } catch (error) {
      if (error instanceof ApiValidationError) { setFieldErrors(error.errors); setMessage(error.message); const keys = Object.keys(error.errors); if (keys.some((k) => k === "name" || k === "category_id" || k === "brand_id")) setTab("identity"); else if (keys.some((k) => k.startsWith("variants"))) setTab("variations"); else if (keys.some((k) => k.startsWith("warranties"))) setTab("warranty"); }
      else setMessage(error instanceof Error ? error.message : "ذخیره محصول انجام نشد.");
    } finally { setBusy(false); }
  }

  if (loading) return <div className="page"><div className="adminSkeleton"><span/><span/><span/><span/></div></div>;
  const tabs: Array<[Tab, string]> = [["identity","اطلاعات پایه"],["content","محتوا"],["media","رسانه"],["variations","ویژگی و تنوع"],["warranty","گارانتی"],["inventory","انبار"],["shipping","ارسال"],["linked","محصولات مرتبط"],["marketplace","اطلاعات خرید"],["advanced","انتشار"],["seo","سئو و هوش مصنوعی"]];
  const completionChecks = [Boolean(form.name.trim()),Boolean(form.category_id),Boolean(form.variants[0]?.price),Boolean(form.thumbnail_path),Boolean(form.short_description.trim()),Boolean(form.description.trim()),form.variants.some(v=>Boolean(v.sku.trim())),Boolean(form.seo?.meta_title || form.name)];
  const completion = Math.round((completionChecks.filter(Boolean).length / completionChecks.length) * 100);

  return <form className="productWorkbench finalProductWorkbench" onSubmit={(event) => void save(event, "published")} noValidate>
    <div className="productEditorTop"><div><small>مدیریت محصول</small><h1>{productId ? `ویرایش ${form.name || "محصول"}` : copyFrom ? "کپی محصول" : "افزودن محصول"}</h1><div className="productCompletion"><span><i style={{width:`${completion}%`}}/></span><b>{completion.toLocaleString("fa-IR")}٪ تکمیل</b></div></div><div className="editorTopActions"><button type="button" className="secondary" onClick={() => void save(undefined,"draft")} disabled={busy}>ذخیره پیش‌نویس</button><button type="submit" className="primary" disabled={busy}>{busy ? "در حال ذخیره…" : form.status === "published" ? "به‌روزرسانی" : "انتشار محصول"}</button></div></div>
    {message ? <button type="button" className={`inlineNotice ${Object.keys(fieldErrors).length ? "error" : ""}`} onClick={() => setMessage("")}>{message}</button> : null}
    <div className="productEditorLayout"><aside className="productEditorSidebar"><div className="productMiniPreview">{form.thumbnail_path ? <img loading="lazy" decoding="async" src={form.thumbnail_path} alt=""/> : <span>BD</span>}<div><b>{form.name || "محصول بدون عنوان"}</b><small>{form.category_id ? options.categories.find((x)=>x.id===form.category_id)?.name : "دسته انتخاب نشده"}</small>{form.variants[0] ? <strong>{new Intl.NumberFormat("fa-IR").format(form.variants[0].price)} تومان {discount ? `· ${discount}% تخفیف` : ""}</strong> : null}</div></div><nav>{tabs.map(([key,label]) => <button type="button" className={tab===key?"active":""} onClick={()=>setTab(key)} key={key}>{label}{key==="variations"?<em>{form.variants.length.toLocaleString("fa-IR")}</em>:key==="warranty"?<em>{form.warranties.length.toLocaleString("fa-IR")}</em>:null}</button>)}</nav></aside>
      <main className="productEditorMain">
        {tab === "identity" ? <section className="editorSection identityV4"><header><small>اطلاعات محصول</small><h2>اطلاعات پایه</h2></header><div className="productSetupGrid"><div className="setupMain"><div className="formGrid two"><label className="span2">نام محصول<input className={invalid("name")} value={form.name} onChange={(e)=>updateName(e.target.value)} placeholder="گوشی موبایل سامسونگ Galaxy S25 Ultra"/><span className="invalid-feedback">{errorFor("name")}</span></label><label>دسته‌بندی<select className={invalid("category_id")} value={form.category_id} onChange={(e)=>patch("category_id",e.target.value)}><option value="">انتخاب کنید…</option>{options.categories.map((x)=><option key={x.id} value={x.id}>{x.name}</option>)}</select><span className="invalid-feedback">{errorFor("category_id")}</span></label><label>برند<select value={form.brand_id} onChange={(e)=>patch("brand_id",e.target.value)}><option value="">بدون برند</option>{options.brands.map((x)=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>نوع محصول<select value={form.product_type} onChange={(e)=>patch("product_type",e.target.value as Draft["product_type"])}><option value="simple">ساده</option><option value="variable">متغیر</option><option value="virtual">مجازی</option><option value="downloadable">دانلودی</option></select></label><label>SKU اصلی<input dir="ltr" value={form.sku} onChange={(e)=>patch("sku",e.target.value)} placeholder="BD-S25U"/></label><label className="span2 slugField">نامک محصول<div><input dir="ltr" value={form.slug} onChange={(e)=>{setSlugManual(true);patch("slug",slugify(e.target.value))}} placeholder="galaxy-s25-ultra"/><button type="button" className="secondary" onClick={resetSlug}>تولید از عنوان</button></div><small>آدرس نهایی: /product/{form.slug || "نامک-محصول"}</small></label></div><div className="quickCommerceCard"><h3>قیمت و موجودی</h3><div className="formGrid three"><label>قیمت فروش<MoneyInput value={form.variants[0]?.price||0} onValueChange={(value)=>patchVariant(0,{price:value||0})}/></label><label>قیمت قبل تخفیف<MoneyInput value={form.variants[0]?.compare_at_price} onValueChange={(value)=>patchVariant(0,{compare_at_price:value})}/></label><label>موجودی<MoneyInput suffix="عدد" value={form.variants[0]?.stock||0} onValueChange={(value)=>patchVariant(0,{stock:value||0})}/></label><label>قیمت خرید<MoneyInput value={form.buy_price} onValueChange={(value)=>patch("buy_price",value)}/></label><label>حداقل سود<MoneyInput value={form.min_profit} onValueChange={(value)=>patch("min_profit",value)}/></label><label>نشان محصول<input value={form.badge_text} onChange={(e)=>patch("badge_text",e.target.value)} placeholder="پرفروش / جدید"/></label></div></div><label>توضیح کوتاه<textarea rows={4} value={form.short_description} onChange={(e)=>patch("short_description",e.target.value)} placeholder="خلاصه‌ای که کنار گالری و کارت محصول نمایش داده می‌شود."/></label><label>کلمات جستجو<input value={form.search_keywords_text} onChange={(e)=>patch("search_keywords_text",e.target.value)} placeholder="سامسونگ، S25، موبایل پرچمدار"/></label></div><aside className="dalgaImportCard"><span className="dalgaLogo">DALGA</span><h3>دریافت اطلاعات از Dalga</h3><label>شناسه مرجع<input dir="ltr" value={dalgaRef} onChange={e=>setDalgaRef(e.target.value)} placeholder="لینک یا شناسه محصول"/></label><label>دسته Dalga<input dir="ltr" value={dalgaCategory} onChange={e=>setDalgaCategory(e.target.value)} placeholder="mobile / laptop / ..."/></label><button type="button" className="secondary" disabled={dalgaBusy} onClick={()=>void fetchDalga()}>{dalgaBusy?"در حال دریافت…":"دریافت پیش‌نمایش"}</button>{dalgaResult?<div className="dalgaPreview">{dalgaResult.image?<img loading="lazy" decoding="async" src={dalgaResult.image} alt=""/>:null}<b>{dalgaResult.name||"بدون عنوان"}</b><span>خرید: {dalgaResult.buy_price!=null?new Intl.NumberFormat("fa-IR").format(dalgaResult.buy_price):"—"}</span><span>فروش: {dalgaResult.sell_price!=null?new Intl.NumberFormat("fa-IR").format(dalgaResult.sell_price):"—"}</span><small>{dalgaResult.buy_source||""} {dalgaResult.sell_source?`· ${dalgaResult.sell_source}`:""}</small><button type="button" className="primary" onClick={applyDalga}>اعمال روی محصول</button></div>:null}<label className="switchRow"><input type="checkbox" checked={form.auto_pricing_enabled} onChange={e=>patch("auto_pricing_enabled",e.target.checked)}/><span><b>قیمت‌گذاری خودکار</b><small>با ثبت شناسه مرجع فعال می‌شود</small></span></label><label>شناسه مرجع ذخیره‌شده<input dir="ltr" value={form.pricing_reference} onChange={e=>patch("pricing_reference",e.target.value)}/></label></aside></div></section> : null}

        {tab === "content" ? <section className="editorSection"><header><small>محتوا</small><h2>توضیحات و مشخصات</h2></header><RichEditor value={form.description} onChange={(value)=>patch("description",value)} label="توضیحات کامل محصول"/><div className="contentSplit"><PairListEditor title="مشخصات فنی" leftLabel="عنوان" rightLabel="مقدار" value={form.specifications_text.replace(/: /g,"|")} onChange={(value)=>patch("specifications_text",value.split("\n").map((l)=>l.replace("|",": ")).join("\n"))}/><StringListEditor title="نکات برجسته" value={form.highlights_text} onChange={(value)=>patch("highlights_text",value)} placeholder="ویژگی برجسته"/></div><label>یادداشت پس از خرید<textarea rows={3} value={form.purchase_note} onChange={(e)=>patch("purchase_note",e.target.value)}/></label></section> : null}

        {tab === "media" ? <section className="editorSection"><header><small>رسانه</small><h2>تصویر شاخص و گالری</h2></header><div className="mediaSelectionSummary"><div><b>تصویر شاخص</b>{form.thumbnail_path?<img loading="lazy" decoding="async" src={form.thumbnail_path} alt=""/>:<span>انتخاب نشده</span>}<button type="button" className="secondary" onClick={()=>patch("thumbnail_path","")}>پاک کردن</button></div><div><b>گالری ({form.gallery.length.toLocaleString("fa-IR")})</b><div>{form.gallery.slice(0,8).map((url)=><img loading="lazy" decoding="async" src={url} alt="" key={url}/>)}</div><button type="button" className="secondary" onClick={()=>patch("gallery",[])}>پاک کردن گالری</button></div></div><h3>انتخاب تصویر شاخص</h3><MediaLibraryInline selectedUrls={form.thumbnail_path?[form.thumbnail_path]:[]} onUse={(items)=>patch("thumbnail_path",items[0]?.url||"")}/><h3>انتخاب تصاویر گالری</h3><MediaLibraryInline multiple selectedUrls={form.gallery} onUse={(items)=>patch("gallery",items.map((x)=>x.url))}/></section> : null}

        {tab === "variations" ? <section className="editorSection"><header><small>تنوع محصول</small><h2>ویژگی‌ها و تنوع‌ها</h2></header><div className="attributeBuilder"><div className="sectionTitleRow"><div><b>ویژگی‌های قابل انتخاب</b><small>هر ویژگی می‌تواند چند مقدار داشته باشد.</small></div><button type="button" className="secondary" onClick={()=>patch("attribute_groups",[...form.attribute_groups,{name:"",values:[""]}])}>ویژگی</button></div>{form.attribute_groups.map((group,index)=><article key={index}><label>نام ویژگی<input value={group.name} onChange={(e)=>patch("attribute_groups",form.attribute_groups.map((g,i)=>i===index?{...g,name:e.target.value}:g))} placeholder="رنگ"/></label><label>مقادیر<input value={group.values.join("، ")} onChange={(e)=>patch("attribute_groups",form.attribute_groups.map((g,i)=>i===index?{...g,values:e.target.value.split(/[،,]/).map((v)=>v.trim())}:g))} placeholder="مشکی، سفید، آبی"/><small>مقادیر را با ویرگول جدا کنید.</small></label><button type="button" className="dangerAction" onClick={()=>patch("attribute_groups",form.attribute_groups.filter((_,i)=>i!==index))}>حذف</button></article>)}<button type="button" className="primary" onClick={generateVariations}>ساخت خودکار تنوع‌ها</button></div><div className="variantTableWrap"><table className="variantTable"><thead><tr><th>تصویر</th><th>تنوع</th><th>SKU</th><th>قیمت</th><th>قیمت قبل تخفیف</th><th>موجودی</th><th>وزن</th><th/></tr></thead><tbody>{form.variants.map((variant,index)=><tr key={variant.localKey}><td data-label="تصویر"><button type="button" className="variantImagePicker" onClick={()=>setVariantMediaIndex(index)}>{variant.image_path?<img loading="lazy" decoding="async" src={variant.image_path} alt={variant.name}/>:<span>تصویر</span>}</button></td><td data-label="تنوع"><b>{variant.name}</b>{Object.entries(variant.attributes||{}).map(([k,v])=><small key={k}>{k}: {v}</small>)}</td><td data-label="SKU"><input dir="ltr" className={invalid(`variants.${index}.sku`)} value={variant.sku} onChange={(e)=>patchVariant(index,{sku:e.target.value})}/><span className="invalid-feedback">{errorFor(`variants.${index}.sku`)}</span></td><td data-label="قیمت"><MoneyInput value={variant.price} onValueChange={(value)=>patchVariant(index,{price:value||0})}/></td><td data-label="قیمت قبل تخفیف"><MoneyInput value={variant.compare_at_price} onValueChange={(value)=>patchVariant(index,{compare_at_price:value})}/></td><td data-label="موجودی"><MoneyInput suffix="عدد" value={variant.stock} onValueChange={(value)=>patchVariant(index,{stock:value||0})}/></td><td data-label="وزن"><MoneyInput suffix="گرم" value={variant.weight_grams} onValueChange={(value)=>patchVariant(index,{weight_grams:value})}/></td><td data-label="عملیات"><button type="button" className="dangerAction" onClick={()=>patch("variants",form.variants.filter((_,i)=>i!==index))}>حذف</button></td></tr>)}</tbody></table></div>{variantMediaIndex!==null&&form.variants[variantMediaIndex]?<div className="variantMediaEditor"><header><div><small>تصویر تنوع</small><h3>تصویر {form.variants[variantMediaIndex].name}</h3></div><div><button type="button" className="secondary" onClick={()=>patchVariant(variantMediaIndex,{image_path:null})}>حذف تصویر</button><button type="button" className="secondary" onClick={()=>setVariantMediaIndex(null)}>بستن</button></div></header><MediaLibraryInline selectedUrls={form.variants[variantMediaIndex].image_path?[form.variants[variantMediaIndex].image_path!]:[]} onUse={(items)=>{patchVariant(variantMediaIndex,{image_path:items[0]?.url||null});setVariantMediaIndex(null)}} compact/></div>:null}<button type="button" className="secondary" onClick={()=>patch("variants",[...form.variants,blankVariant()])}>افزودن تنوع دستی</button></section> : null}

        {tab === "warranty" ? <section className="editorSection"><header><small>گارانتی</small><h2>گارانتی‌های قابل انتخاب</h2><p>برای یک محصول چند گارانتی تعریف کنید؛ قیمت هر گارانتی می‌تواند ثابت یا درصدی باشد و حتی روی همین محصول Override شود.</p></header>{!warrantyRows.length?<div className="emptyState">هنوز گارانتی عمومی تعریف نشده است. از بخش تنظیمات گارانتی‌ها یک گارانتی بسازید.</div>:<div className="warrantyMatrix">{warrantyRows.map((w)=>{const assigned=form.warranties.find((x)=>x.warranty_id===w.id);return <article className={assigned?"active":""} key={w.id}><label className="checkLabel"><input type="checkbox" checked={Boolean(assigned)} onChange={(e)=>patch("warranties",e.target.checked?[...form.warranties,{warranty_id:w.id,pricing_type:w.pricing_type,amount:w.amount,max_amount:w.max_amount,is_default:form.warranties.length===0}]:form.warranties.filter((x)=>x.warranty_id!==w.id))}/><span><b>{w.name}</b><small>{w.provider_name||"بدون شرکت"} · {w.duration_months?`${w.duration_months} ماه`:"بدون مدت"}</small></span></label>{assigned?<div className="formGrid three"><label>نوع قیمت<select value={assigned.pricing_type||w.pricing_type} onChange={(e)=>patch("warranties",form.warranties.map((x)=>x.warranty_id===w.id?{...x,pricing_type:e.target.value as "fixed"|"percent"}:x))}><option value="fixed">مبلغ ثابت</option><option value="percent">درصدی</option></select></label><label>{(assigned.pricing_type||w.pricing_type)==="percent"?"درصد":"مبلغ"}{(assigned.pricing_type||w.pricing_type)==="percent"?<input type="number" min="0" step="0.1" value={assigned.amount??w.amount} onChange={(e)=>patch("warranties",form.warranties.map((x)=>x.warranty_id===w.id?{...x,amount:Number(e.target.value)}:x))}/>:<MoneyInput value={assigned.amount??w.amount} onValueChange={(value)=>patch("warranties",form.warranties.map((x)=>x.warranty_id===w.id?{...x,amount:value}:x))}/>}</label>{(assigned.pricing_type||w.pricing_type)==="percent"?<label>سقف مبلغ<MoneyInput value={assigned.max_amount??w.max_amount} onValueChange={(value)=>patch("warranties",form.warranties.map((x)=>x.warranty_id===w.id?{...x,max_amount:value}:x))}/></label>:null}<label className="switchRow"><input type="radio" name="defaultWarranty" checked={Boolean(assigned.is_default)} onChange={()=>patch("warranties",form.warranties.map((x)=>({...x,is_default:x.warranty_id===w.id})))}/><span><b>پیش‌فرض</b><small>ابتدا انتخاب شود</small></span></label></div>:null}</article>})}</div>}</section> : null}

        {tab === "inventory" ? <section className="editorSection"><header><small>انبار</small><h2>انبار و محدودیت خرید</h2></header><div className="inventoryMatrix">{form.variants.map((variant,index)=><article key={variant.localKey}><div><b>{variant.name}</b><small>{variant.sku||"بدون SKU"}</small></div><label>موجودی<MoneyInput suffix="عدد" value={variant.stock} onValueChange={(value)=>patchVariant(index,{stock:value||0})}/></label><label>حد هشدار<MoneyInput suffix="عدد" value={variant.low_stock_threshold} onValueChange={(value)=>patchVariant(index,{low_stock_threshold:value||0})}/></label></article>)}</div><div className="formGrid three"><label className="switchRow"><input type="checkbox" checked={Boolean(form.commerce_options.sold_individually)} onChange={(e)=>patch("commerce_options",{...form.commerce_options,sold_individually:e.target.checked})}/><span><b>فروش تکی</b><small>هر سفارش فقط یک عدد</small></span></label><label>حداقل تعداد خرید<input type="number" min="1" value={Number(form.commerce_options.min_quantity||1)} onChange={(e)=>patch("commerce_options",{...form.commerce_options,min_quantity:Number(e.target.value)})}/></label><label>حداکثر تعداد خرید<input type="number" min="1" value={form.commerce_options.max_quantity??""} onChange={(e)=>patch("commerce_options",{...form.commerce_options,max_quantity:e.target.value?Number(e.target.value):null})}/></label><label>پیش‌فروش<select value={String(form.commerce_options.backorders||"no")} onChange={(e)=>patch("commerce_options",{...form.commerce_options,backorders:e.target.value as "no"|"notify"|"yes"})}><option value="no">غیرفعال</option><option value="notify">فعال با اطلاع مشتری</option><option value="yes">فعال</option></select></label></div></section> : null}

        {tab === "shipping" ? <section className="editorSection"><header><small>ارسال</small><h2>ارسال و زمان آماده‌سازی</h2></header><div className="formGrid three"><label>زمان آماده‌سازی (روز)<input type="number" min="0" value={form.shipping_options.handling_time??""} onChange={(e)=>patch("shipping_options",{...form.shipping_options,handling_time:e.target.value?Number(e.target.value):null})}/></label><label>کلاس ارسال<input value={String(form.shipping_options.shipping_class||"")} onChange={(e)=>patch("shipping_options",{...form.shipping_options,shipping_class:e.target.value})}/></label><label className="switchRow"><input type="checkbox" checked={Boolean(form.shipping_options.free_shipping)} onChange={(e)=>patch("shipping_options",{...form.shipping_options,free_shipping:e.target.checked})}/><span><b>ارسال رایگان</b><small>هزینه این کالا صفر شود</small></span></label><label>طول (cm)<input type="number" min="0" value={form.dimensions.length??""} onChange={(e)=>patch("dimensions",{...form.dimensions,length:e.target.value?Number(e.target.value):null})}/></label><label>عرض (cm)<input type="number" min="0" value={form.dimensions.width??""} onChange={(e)=>patch("dimensions",{...form.dimensions,width:e.target.value?Number(e.target.value):null})}/></label><label>ارتفاع (cm)<input type="number" min="0" value={form.dimensions.height??""} onChange={(e)=>patch("dimensions",{...form.dimensions,height:e.target.value?Number(e.target.value):null})}/></label></div><div className="shippingMethodChecks"><h3>روش‌های مجاز برای این محصول</h3><p>اگر هیچ‌کدام انتخاب نشود، همه روش‌های فعال مجاز هستند.</p>{shippingRows.map((method)=><label className="checkLabel" key={method.id}><input type="checkbox" checked={(form.shipping_options.allowed_method_ids||[]).includes(method.id)} onChange={(e)=>{const ids=form.shipping_options.allowed_method_ids||[];patch("shipping_options",{...form.shipping_options,allowed_method_ids:e.target.checked?[...ids,method.id]:ids.filter((id)=>id!==method.id)})}}/><span><b>{method.name}</b><small>{method.description||`${method.estimated_days_min||0} تا ${method.estimated_days_max||0} روز`}</small></span></label>)}</div></section> : null}

        {tab === "linked" ? <section className="editorSection"><header><small>محصولات مرتبط</small><h2>محصولات مرتبط و فروش مکمل</h2></header><div className="relationPickerGrid"><ProductRelationPicker title="پیشنهاد ارتقا" hint="نسخه بهتر یا گران‌تر" value={form.linked_products.upsells||[]} onChange={(upsells)=>patch("linked_products",{...form.linked_products,upsells})}/><ProductRelationPicker title="فروش مکمل" hint="مناسب سبد خرید" value={form.linked_products.cross_sells||[]} onChange={(cross_sells)=>patch("linked_products",{...form.linked_products,cross_sells})}/><ProductRelationPicker title="محصولات گروهی" hint="یک مجموعه یا باندل" value={form.linked_products.grouped||[]} onChange={(grouped)=>patch("linked_products",{...form.linked_products,grouped})}/></div></section> : null}

        {tab === "marketplace" ? <section className="editorSection"><header><small>اطلاعات تکمیلی</small><h2>اطلاعات خرید</h2></header><RichEditor value={form.expert_review} onChange={(value)=>patch("expert_review",value)} label="نقد و بررسی تخصصی"/><div className="structuredEditorGrid"><PairListEditor title="سوالات متداول" leftLabel="پرسش" rightLabel="پاسخ" rightMultiline value={form.faq_text} onChange={(value)=>patch("faq_text",value)}/><PairListEditor title="تب‌های سفارشی" leftLabel="عنوان" rightLabel="محتوا" rightMultiline value={form.custom_tabs_text} onChange={(value)=>patch("custom_tabs_text",value)}/><StringListEditor title="ویدیوهای محصول" value={form.video_urls_text} onChange={(value)=>patch("video_urls_text",value)} placeholder="لینک ویدیو"/></div><div className="formGrid three"><label>اصالت کالا<select value={form.authenticity} onChange={(e)=>patch("authenticity",e.target.value)}><option value="original">اصل</option><option value="non_original">غیراصل با اطلاع خریدار</option><option value="refurbished">بازسازی‌شده</option><option value="used">کارکرده</option><option value="unknown">نامشخص</option></select></label><label className="span2">شرایط مرجوعی<input value={form.return_policy} onChange={(e)=>patch("return_policy",e.target.value)}/></label></div></section> : null}

        {tab === "advanced" ? <section className="editorSection"><header><small>انتشار</small><h2>انتشار و فروش ویژه</h2></header><div className="formGrid three"><label>وضعیت<select value={form.status} onChange={(e)=>patch("status",e.target.value as Draft["status"])}><option value="draft">پیش‌نویس</option><option value="published">منتشرشده</option><option value="archived">بایگانی</option></select></label><label>تاریخ انتشار<PersianDateTimePicker value={form.published_at} onChange={(value)=>patch("published_at",value)} /></label><label>اولویت نمایش<input type="number" min="0" value={form.catalog_order} onChange={(e)=>patch("catalog_order",Number(e.target.value))}/></label><label>شروع فروش ویژه<PersianDateTimePicker value={form.sale_starts_at} onChange={(value)=>patch("sale_starts_at",value)} /></label><label>پایان فروش ویژه<PersianDateTimePicker value={form.sale_ends_at} onChange={(value)=>patch("sale_ends_at",value)} /></label><label className="switchRow"><input type="checkbox" checked={form.sale_countdown_enabled} onChange={(e)=>patch("sale_countdown_enabled",e.target.checked)}/><span><b>نمایش شمارنده</b><small>نمایش زمان باقی‌مانده</small></span></label><label className="switchRow"><input type="checkbox" checked={form.is_featured} onChange={(e)=>patch("is_featured",e.target.checked)}/><span><b>محصول ویژه</b><small>نمایش در ریل‌های ویژه</small></span></label><label className="switchRow"><input type="checkbox" checked={form.allow_reviews} onChange={(e)=>patch("allow_reviews",e.target.checked)}/><span><b>دیدگاه محصول</b><small>فعال باشد</small></span></label><label>نمایش در کاتالوگ<select value={form.catalog_visibility} onChange={(e)=>patch("catalog_visibility",e.target.value as Draft["catalog_visibility"])}><option value="visible">فروشگاه و جستجو</option><option value="catalog">فقط فروشگاه</option><option value="search">فقط جستجو</option><option value="hidden">مخفی</option></select></label></div></section> : null}

        {tab === "seo" ? <SeoPanel title={form.name} slug={form.slug||form.name} content={`${form.short_description}\n${form.description}\n${form.expert_review}`} excerpt={form.short_description} type="product" seo={form.seo as SeoFormValue} onChange={(value)=>patch("seo",value as ProductSeoInput)}/> : null}
      </main></div>
    <footer className="stickySaveBar"><div><span className={dirty?"dirty":"saved"}>{dirty?"تغییرات ذخیره‌نشده":<><Icon name="check"/> همه تغییرات ذخیره شده</>}</span><small>{productId?"ویرایش محصول":"محصول جدید"}</small></div><div><button type="button" className="secondary" onClick={()=>router.push("/products")}>انصراف</button><button type="submit" className="primary" disabled={busy}>{busy?"در حال ذخیره…":"ذخیره تغییرات"}</button></div></footer>
  </form>;
}
