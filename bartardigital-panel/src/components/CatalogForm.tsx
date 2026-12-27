"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RichEditor } from "@/components/RichEditor";
import { MediaLibraryInline } from "@/components/MediaLibraryInline";
import { SeoPanel, type SeoFormValue } from "@/components/SeoPanel";
import { brand, brands, categories, category, createBrand, createCategory, type CatalogEntity, updateBrand, updateCategory } from "@/lib/api";

type Kind = "category" | "brand";
type Tab = "identity" | "content" | "media" | "filters" | "faq" | "seo";

const empty = (kind: Kind): Partial<CatalogEntity> => ({ name: "", slug: "", description: "", parent_id: null, image_path: "", logo_path: "", position: 0, is_active: true, seo_content_top: "", seo_content_bottom: "", seo_content: "", seo_faq: [], filter_schema: {}, landing_layout: {}, seo: { robots_index: true, robots_follow: true, schema_type: kind === "category" ? "CollectionPage" : "Brand", sitemap_priority: .7, sitemap_changefreq: "weekly" } });

export function CatalogForm({ kind, entityId }: { kind: Kind; entityId?: string }) {
  const router = useRouter();
  const [form, setForm] = useState<Partial<CatalogEntity>>(empty(kind));
  const [allCategories, setAllCategories] = useState<CatalogEntity[]>([]);
  const [tab, setTab] = useState<Tab>("identity");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(entityId));
  const [message, setMessage] = useState("");
  const [filterJson, setFilterJson] = useState("{}");
  const [layoutJson, setLayoutJson] = useState("{}");

  useEffect(() => {
    if (kind === "category") void categories().then(setAllCategories);
    if (!entityId) return;
    const loader = kind === "category" ? category(entityId) : brand(entityId);
    void loader.then((row) => { setForm({ ...empty(kind), ...row, seo: row.seo || empty(kind).seo }); setFilterJson(JSON.stringify(row.filter_schema || {}, null, 2)); setLayoutJson(JSON.stringify(row.landing_layout || {}, null, 2)); }).catch((error) => setMessage(error instanceof Error ? error.message : "اطلاعات دریافت نشد.")).finally(() => setLoading(false));
  }, [entityId, kind]);

  const patch = <K extends keyof CatalogEntity>(key: K, value: CatalogEntity[K]) => setForm((current) => ({ ...current, [key]: value }));
  const faqs = form.seo_faq || [];

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form.name?.trim()) { setMessage("نام الزامی است."); return; }
    setBusy(true);
    try {
      const payload = { ...form, filter_schema: filterJson.trim() ? JSON.parse(filterJson) : {}, landing_layout: layoutJson.trim() ? JSON.parse(layoutJson) : {} };
      const result = entityId
        ? kind === "category" ? await updateCategory(entityId, payload) : await updateBrand(entityId, payload)
        : kind === "category" ? await createCategory(payload) : await createBrand(payload);
      setMessage(`${kind === "category" ? "دسته" : "برند"} ذخیره شد.`);
      if (!entityId) router.replace(`/catalog/${kind === "category" ? "categories" : "brands"}/${result.id}/edit`);
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "ذخیره انجام نشد. JSON فیلترها را هم بررسی کنید."); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="page"><div className="editorPageSkeleton"><i /><i /><i /></div></div>;
  const title = kind === "category" ? "دسته‌بندی" : "برند";
  const image = kind === "category" ? form.image_path : form.logo_path;
  const content = kind === "category" ? `${form.seo_content_top || ""}${form.description || ""}${form.seo_content_bottom || ""}` : `${form.description || ""}${form.seo_content || ""}`;

  return <form className="page taxonomyEditorPage" onSubmit={save}>
    <div className="pageHead"><div><small>صفحه دسته و برند</small><h1>{entityId ? `ویرایش ${title}` : `افزودن ${title}`}</h1><p>هر {title} یک صفحه فرود مستقل با محتوا، پرسش‌های متداول، فیلتر و رسانه و آنالیز سئوی کامل دارد.</p></div><div className="pageActions"><button type="button" className="secondary" onClick={() => router.push("/catalog")}>بازگشت</button><button type="submit" className="primary" disabled={busy}>{busy ? "در حال ذخیره…" : "ذخیره تغییرات"}</button></div></div>
    {message ? <button type="button" className="inlineNotice" onClick={() => setMessage("")}>{message}</button> : null}
    <div className="taxonomyEditorShell"><aside className="taxonomyEditorNav">{([['identity','اطلاعات اصلی'],['content','محتوای صفحه'],['media','تصویر و رسانه'],['filters','فیلتر و چیدمان'],['faq','سوالات متداول'],['seo','سئو و هوش مصنوعی']] as Array<[Tab,string]>).map(([key,label]) => <button type="button" key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}><i className={tab === key ? "tabDot active" : "tabDot"} aria-hidden="true" />{label}</button>)}</aside><main className="taxonomyEditorBody">
      {tab === "identity" ? <section className="editorSection"><header><small>اطلاعات اصلی</small><h2>مشخصات {title}</h2></header><div className="formGrid"><label>نام<input autoFocus value={form.name || ""} onChange={(event) => patch("name", event.target.value)} required /></label><label>نامک<input dir="ltr" value={form.slug || ""} onChange={(event) => patch("slug", event.target.value)} placeholder="خالی برای ساخت خودکار" /></label>{kind === "category" ? <label>دسته مادر<select value={form.parent_id || ""} onChange={(event) => patch("parent_id", event.target.value || null)}><option value="">بدون والد</option>{allCategories.filter((row) => row.id !== entityId).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label> : null}<label>ترتیب نمایش<input type="number" min="0" value={form.position || 0} onChange={(event) => patch("position", Number(event.target.value))} /></label><label className="switchRow"><input type="checkbox" checked={form.is_active !== false} onChange={(event) => patch("is_active", event.target.checked)} /><span><b>فعال</b><small>نمایش در فروشگاه</small></span></label></div><label>توضیح کوتاه<textarea rows={6} value={form.description || ""} onChange={(event) => patch("description", event.target.value)} /></label></section> : null}
      {tab === "content" ? <section className="editorSection"><header><small>محتوای صفحه</small><h2>محتوای سئویی صفحه</h2><p>این محتوا برای ساخت صفحه دسته/برند غنی و قابل رتبه‌گیری استفاده می‌شود.</p></header>{kind === "category" ? <><RichEditor label="محتوای بالای محصولات" value={form.seo_content_top || ""} onChange={(value) => patch("seo_content_top", value)} /><div className="sectionSpacer" /><RichEditor label="محتوای پایین محصولات" value={form.seo_content_bottom || ""} onChange={(value) => patch("seo_content_bottom", value)} /></> : <RichEditor label="محتوای کامل صفحه برند" value={form.seo_content || ""} onChange={(value) => patch("seo_content", value)} />}</section> : null}
      {tab === "media" ? <section className="editorSection"><header><small>رسانه</small><h2>{kind === "category" ? "تصویر دسته" : "لوگوی برند"}</h2><p>اطلاعات تصویر را در همین صفحه ویرایش کنید.</p></header>{image ? <div className="taxonomyImagePreview"><img loading="lazy" decoding="async" src={image} alt={form.name || title} /><button type="button" className="dangerAction" onClick={() => kind === "category" ? patch("image_path", "") : patch("logo_path", "")}>حذف انتخاب</button></div> : null}<MediaLibraryInline selectedUrls={image ? [image] : []} onUse={(items) => { const url = items[0]?.url || ""; if (kind === "category") patch("image_path", url); else patch("logo_path", url); }} /></section> : null}
      {tab === "filters" ? <section className="editorSection"><header><small>چیدمان و فیلتر</small><h2>فیلترها و چیدمان صفحه</h2><p>برای هر دسته می‌توانید ساختار فیلتر و بلوک‌های صفحه فرود مستقل داشته باشید.</p></header><div className="codeGrid"><label>ساختار فیلترها (JSON)<textarea dir="ltr" rows={20} value={filterJson} onChange={(event) => setFilterJson(event.target.value)} placeholder={'{\n  "filters": ["brand", "price", "color"]\n}'} /></label><label>چیدمان صفحه (JSON)<textarea dir="ltr" rows={20} value={layoutJson} onChange={(event) => setLayoutJson(event.target.value)} placeholder={'{\n  "hero": true,\n  "faq_position": "bottom"\n}'} /></label></div></section> : null}
      {tab === "faq" ? <section className="editorSection"><header><small>پرسش‌های متداول</small><h2>سوالات متداول {title}</h2><p>پرسش‌ها در صفحه و داده ساختاریافته استفاده می‌شوند.</p></header><div className="faqBuilder">{faqs.map((faq, index) => <article key={index}><header><b>سوال {index + 1}</b><button type="button" className="dangerAction" onClick={() => patch("seo_faq", faqs.filter((_, current) => current !== index))}>حذف</button></header><label>سوال<input value={faq.question} onChange={(event) => patch("seo_faq", faqs.map((item, current) => current === index ? { ...item, question: event.target.value } : item))} /></label><label>پاسخ<textarea rows={5} value={faq.answer} onChange={(event) => patch("seo_faq", faqs.map((item, current) => current === index ? { ...item, answer: event.target.value } : item))} /></label></article>)}</div><button type="button" className="secondary wideAction" onClick={() => patch("seo_faq", [...faqs, { question: "", answer: "" }])}>افزودن سوال متداول</button></section> : null}
      {tab === "seo" ? <SeoPanel title={form.name || ""} slug={form.slug || form.name || ""} content={content} excerpt={form.description || ""} type={kind} seo={(form.seo || {}) as SeoFormValue} onChange={(seo) => patch("seo", seo)} /> : null}
    </main></div>
    <footer className="stickySaveBar"><div><b>{title} {form.name || "جدید"}</b><small>صفحه اختصاصی فروشگاه</small></div><div><button type="button" className="secondary" onClick={() => router.push("/catalog")}>انصراف</button><button type="submit" className="primary" disabled={busy}>ذخیره</button></div></footer>
  </form>;
}
