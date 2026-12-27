"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { Icon } from "@/components/Icon";

export interface SeoFormValue {
  meta_title?: string;
  meta_description?: string;
  focus_keyphrase?: string;
  canonical_url?: string;
  robots_index?: boolean;
  robots_follow?: boolean;
  robots_noarchive?: boolean;
  robots_nosnippet?: boolean;
  schema_type?: string;
  schema_json?: Record<string, unknown> | null;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  twitter_title?: string;
  twitter_description?: string;
  twitter_image?: string;
  breadcrumb_title?: string;
  sitemap_priority?: number;
  sitemap_changefreq?: string;
}

interface SeoCheck { code: string; message: string; passed: boolean; status: "good" | "problem" | "improvement"; weight: number; group: string; context?: Record<string, unknown>; }
interface SeoAnalysis { seo_score: number; readability_score: number; overall_score: number; grade: string; checks: SeoCheck[]; recommendations: SeoCheck[]; statistics: Record<string, unknown>; analyzer_version: string; }
interface AiAnalysis { overall_score: number; summary: string; strengths: string[]; critical_issues: string[]; seo_suggestions: string[]; readability_suggestions: string[]; conversion_suggestions: string[]; fact_risks: string[]; rewritten_title: string; rewritten_meta_description: string; suggested_outline: string[]; suggested_keywords: string[]; }
interface AiResponse { data: { provider: string; model?: string | null; available: boolean; message?: string; analysis: AiAnalysis } }

interface Props {
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  type?: "product" | "category" | "brand" | "post" | "page";
  seo: SeoFormValue;
  onChange: (value: SeoFormValue) => void;
}

const groupLabels: Record<string, string> = { seo: "پایه سئو", keyphrase: "عبارت کلیدی", structure: "ساختار محتوا", readability: "خوانایی", links: "لینک‌ها", media: "رسانه", performance: "عملکرد", technical: "فنی", social: "شبکه‌های اجتماعی", schema: "داده ساختاریافته" };

export function SeoPanel({ title, slug, content, excerpt = "", type = "post", seo, onChange }: Props) {
  const [analysis, setAnalysis] = useState<SeoAnalysis | null>(null);
  const [tab, setTab] = useState<"analysis" | "search" | "social" | "schema" | "advanced" | "ai">("analysis");
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [ai, setAi] = useState<AiResponse["data"] | null>(null);
  const [error, setError] = useState("");
  const [schemaText, setSchemaText] = useState(() => seo.schema_json ? JSON.stringify(seo.schema_json, null, 2) : "");

  useEffect(() => {
    const abort = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await api<{ data: SeoAnalysis }>("/admin/seo/analyze", { method: "POST", signal: abort.signal, body: JSON.stringify({ content: { title, slug, content, excerpt, type }, seo: { ...seo, canonical_required: false } }) });
        setAnalysis(response.data);
        setError("");
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "تحلیل سئو انجام نشد.");
      } finally { setLoading(false); }
    }, 550);
    return () => { window.clearTimeout(timer); abort.abort(); };
  }, [content, excerpt, seo, slug, title, type]);

  const grouped = useMemo(() => {
    const map = new Map<string, SeoCheck[]>();
    (analysis?.checks || []).forEach((check) => map.set(check.group, [...(map.get(check.group) || []), check]));
    return Array.from(map.entries());
  }, [analysis]);

  async function reviewWithAi() {
    setAiLoading(true); setError("");
    try {
      const response = await api<AiResponse>("/admin/ai/content-review", { method: "POST", body: JSON.stringify({ title, content, content_type: type, focus_keyphrase: seo.focus_keyphrase || "", audience: "خریداران فارسی‌زبان فروشگاه اینترنتی", tone: "حرفه‌ای، شفاف و متقاعدکننده" }) });
      setAi(response.data);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "تحلیل هوش مصنوعی انجام نشد."); }
    finally { setAiLoading(false); }
  }

  function update<K extends keyof SeoFormValue>(key: K, value: SeoFormValue[K]) { onChange({ ...seo, [key]: value }); }
  function saveSchema(next: string) {
    setSchemaText(next);
    try { update("schema_json", next.trim() ? JSON.parse(next) as Record<string, unknown> : null); setError(""); }
    catch { setError("JSON اسکیما معتبر نیست؛ تا زمان اصلاح ذخیره نمی‌شود."); }
  }

  const score = analysis?.overall_score ?? 0;
  const scoreStyle = { "--score": `${score}%` } as CSSProperties;
  const serpTitle = seo.meta_title || title || "عنوان صفحه";
  const serpDescription = seo.meta_description || excerpt || "توضیحات نتیجه جستجو در این قسمت نمایش داده می‌شود.";
  const absoluteUrl = seo.canonical_url || `https://bartardigital.com/${type === "product" ? "product" : type === "post" ? "blog" : type}/${slug || "sample"}`;

  return <section className="enterpriseSeoPanel">
    <header className="seoHeader"><div><small>تحلیل‌گر سئو · نسخه {analysis?.analyzer_version || "2"}</small><h3>سئو، خوانایی و تحلیل هوشمند</h3><p>تحلیل لحظه‌ای مشابه افزونه‌های حرفه‌ای وردپرس، با کنترل کامل متا، اسکیما و شبکه اجتماعی.</p></div><div className="seoScoreDial"><span style={scoreStyle}>{loading ? "…" : score}</span><div><b>{analysis?.grade === "excellent" ? "عالی" : analysis?.grade === "good" ? "خوب" : analysis?.grade === "needs_improvement" ? "نیازمند بهبود" : "ضعیف"}</b><small>سئو {analysis?.seo_score ?? 0} · خوانایی {analysis?.readability_score ?? 0}</small></div></div></header>
    <nav className="seoTabs"><button type="button" className={tab === "analysis" ? "active" : ""} onClick={() => setTab("analysis")}>آنالیز</button><button type="button" className={tab === "search" ? "active" : ""} onClick={() => setTab("search")}>گوگل</button><button type="button" className={tab === "social" ? "active" : ""} onClick={() => setTab("social")}>شبکه اجتماعی</button><button type="button" className={tab === "schema" ? "active" : ""} onClick={() => setTab("schema")}>اسکیما</button><button type="button" className={tab === "advanced" ? "active" : ""} onClick={() => setTab("advanced")}>پیشرفته</button><button type="button" className={tab === "ai" ? "active" : ""} onClick={() => setTab("ai")}>✦ تحلیل AI</button></nav>

    {error ? <button type="button" className="inlineNotice error" onClick={() => setError("")}>{error}</button> : null}

    {tab === "analysis" ? <div className="seoAnalysisLayout"><div className="seoPrimaryFields"><label>عبارت کلیدی اصلی<input value={seo.focus_keyphrase || ""} onChange={(event) => update("focus_keyphrase", event.target.value)} placeholder="عبارت کلیدی اصلی" /></label><div className="seoMetrics"><div><b>{String(analysis?.statistics.word_count ?? 0)}</b><span>واژه</span></div><div><b>{String(analysis?.statistics.title_length ?? 0)}</b><span>عنوان</span></div><div><b>{String(analysis?.statistics.description_length ?? 0)}</b><span>متا</span></div><div><b>{String((analysis?.statistics.headings as { total?: number } | undefined)?.total ?? 0)}</b><span>سرفصل</span></div><div><b>{String((analysis?.statistics.images as { total?: number } | undefined)?.total ?? 0)}</b><span>تصویر</span></div></div>{grouped.map(([group, checks]) => <details className="seoCheckGroup" open={checks.some((check) => !check.passed)} key={group}><summary><span>{groupLabels[group] || group}</span><b>{checks.filter((check) => check.passed).length.toLocaleString("fa-IR")}/{checks.length.toLocaleString("fa-IR")}</b></summary><div>{checks.map((check) => <article className={`seoCheck ${check.status}`} key={check.code}><i>{check.passed ? <Icon name="check"/> : check.status === "problem" ? <Icon name="close"/> : <Icon name="help"/>}</i><div><b>{check.message}</b><small>اهمیت: {check.weight.toLocaleString("fa-IR")}</small></div></article>)}</div></details>)}</div><aside className="seoRecommendations"><h4>اولویت‌های اصلاح</h4>{analysis?.recommendations.length ? analysis.recommendations.map((item) => <div key={item.code}><i><Icon name="external"/></i><span>{item.message}</span></div>) : <div className="seoSuccess">مشکل مهمی پیدا نشد.</div>}</aside></div> : null}

    {tab === "search" ? <div className="seoSearchGrid"><div className="seoForm"><label>عنوان سئو<input maxLength={70} value={seo.meta_title || ""} onChange={(event) => update("meta_title", event.target.value)} /><small>{(seo.meta_title || "").length.toLocaleString("fa-IR")}/۷۰</small></label><label>توضیحات متا<textarea rows={5} maxLength={200} value={seo.meta_description || ""} onChange={(event) => update("meta_description", event.target.value)} /><small>{(seo.meta_description || "").length.toLocaleString("fa-IR")}/۲۰۰</small></label><label>Canonical URL<input dir="ltr" value={seo.canonical_url || ""} onChange={(event) => update("canonical_url", event.target.value)} placeholder={absoluteUrl} /></label><label>عنوان Breadcrumb<input value={seo.breadcrumb_title || ""} onChange={(event) => update("breadcrumb_title", event.target.value)} /></label></div><div><div className="previewSwitcher"><b>پیش‌نمایش نتیجه گوگل</b><span>دسکتاپ و موبایل</span></div><div className="googlePreview desktop"><small>{absoluteUrl}</small><h4>{serpTitle}</h4><p>{serpDescription}</p></div><div className="googlePreview mobile"><small>{absoluteUrl}</small><h4>{serpTitle}</h4><p>{serpDescription}</p></div></div></div> : null}

    {tab === "social" ? <div className="seoSocialGrid"><div className="seoForm"><label>عنوان Open Graph<input value={seo.og_title || ""} onChange={(event) => update("og_title", event.target.value)} /></label><label>توضیحات Open Graph<textarea rows={4} value={seo.og_description || ""} onChange={(event) => update("og_description", event.target.value)} /></label><label>تصویر اشتراک‌گذاری<input dir="ltr" value={seo.og_image || ""} onChange={(event) => update("og_image", event.target.value)} placeholder="1200×630" /></label><label>عنوان X / Twitter<input value={seo.twitter_title || ""} onChange={(event) => update("twitter_title", event.target.value)} /></label><label>توضیحات X / Twitter<textarea rows={3} value={seo.twitter_description || ""} onChange={(event) => update("twitter_description", event.target.value)} /></label></div><div className="socialPreview">{seo.og_image ? <img loading="lazy" decoding="async" src={seo.og_image} alt="پیش‌نمایش شبکه اجتماعی" /> : <div className="socialImagePlaceholder">تصویر ۱۲۰۰×۶۳۰</div>}<div><small>bartardigital.com</small><h4>{seo.og_title || serpTitle}</h4><p>{seo.og_description || serpDescription}</p></div></div></div> : null}

    {tab === "schema" ? <div className="schemaEditor"><div className="seoForm"><label>نوع اسکیما<select value={seo.schema_type || ""} onChange={(event) => update("schema_type", event.target.value)}><option value="">انتخاب خودکار</option><option value="Product">Product</option><option value="Article">Article</option><option value="BlogPosting">BlogPosting</option><option value="WebPage">WebPage</option><option value="FAQPage">FAQPage</option><option value="CollectionPage">CollectionPage</option><option value="Organization">Organization</option></select></label><p className="mutedHint">برای محصول‌ها، دسته‌ها، برندها و مقاله‌ها نوع مناسب را تعیین کنید. JSON سفارشی روی اسکیما خودکار ادغام می‌شود.</p></div><label className="schemaCode">JSON-LD سفارشی<textarea dir="ltr" spellCheck={false} rows={18} value={schemaText} onChange={(event) => saveSchema(event.target.value)} placeholder={'{\n  "@type": "Product"\n}'} /></label></div> : null}

    {tab === "advanced" ? <div className="advancedSeoGrid"><section><h4>Robots</h4><label className="switchRow"><input type="checkbox" checked={seo.robots_index !== false} onChange={(event) => update("robots_index", event.target.checked)} /><span><b>Index</b><small>اجازه نمایش در نتایج جستجو</small></span></label><label className="switchRow"><input type="checkbox" checked={seo.robots_follow !== false} onChange={(event) => update("robots_follow", event.target.checked)} /><span><b>Follow</b><small>دنبال‌کردن لینک‌های این صفحه</small></span></label><label className="switchRow"><input type="checkbox" checked={!seo.robots_noarchive} onChange={(event) => update("robots_noarchive", !event.target.checked)} /><span><b>Archive</b><small>ذخیره نسخه کش‌شده صفحه</small></span></label><label className="switchRow"><input type="checkbox" checked={!seo.robots_nosnippet} onChange={(event) => update("robots_nosnippet", !event.target.checked)} /><span><b>Snippet</b><small>نمایش متن و تصویر در نتیجه</small></span></label></section><section><h4>Sitemap</h4><label>اولویت<select value={String(seo.sitemap_priority ?? .7)} onChange={(event) => update("sitemap_priority", Number(event.target.value))}>{[1,.9,.8,.7,.6,.5,.4,.3,.2,.1].map((value) => <option value={value} key={value}>{value}</option>)}</select></label><label>بازه تغییر<select value={seo.sitemap_changefreq || "weekly"} onChange={(event) => update("sitemap_changefreq", event.target.value)}><option value="always">همیشه</option><option value="hourly">ساعتی</option><option value="daily">روزانه</option><option value="weekly">هفتگی</option><option value="monthly">ماهانه</option><option value="yearly">سالانه</option><option value="never">هرگز</option></select></label></section></div> : null}

    {tab === "ai" ? <div className="aiReview"><header><div><small>هوش مصنوعی محلی</small><h4>بازبینی محتوا با هوش مصنوعی محلی</h4><p>تحلیل کیفیت، سئو، خوانایی، تبدیل، ریسک ادعاها و پیشنهاد بازنویسی؛ بدون ارسال محتوا به سرویس ابری.</p></div><button className="primary" type="button" onClick={reviewWithAi} disabled={aiLoading}>{aiLoading ? "در حال تحلیل…" : "✦ تحلیل محتوا با AI"}</button></header>{ai ? <><div className="aiSummary"><strong>{ai.analysis.overall_score.toLocaleString("fa-IR")}</strong><div><b>{ai.available ? `مدل ${ai.model}` : "تحلیل پایه"}</b><p>{ai.analysis.summary}</p>{ai.message ? <small>{ai.message}</small> : null}</div></div><div className="aiColumns"><AiList title="نقاط قوت" items={ai.analysis.strengths} kind="good" /><AiList title="ایرادهای مهم" items={ai.analysis.critical_issues} kind="bad" /><AiList title="پیشنهادهای سئو" items={ai.analysis.seo_suggestions} /><AiList title="خوانایی" items={ai.analysis.readability_suggestions} /><AiList title="افزایش تبدیل" items={ai.analysis.conversion_suggestions} /><AiList title="ریسک ادعاها" items={ai.analysis.fact_risks} kind="bad" /></div>{ai.analysis.rewritten_title || ai.analysis.rewritten_meta_description ? <section className="aiRewrite"><h4>پیشنهاد بازنویسی</h4>{ai.analysis.rewritten_title ? <div><b>عنوان:</b><p>{ai.analysis.rewritten_title}</p><button type="button" className="secondary" onClick={() => update("meta_title", ai.analysis.rewritten_title)}>استفاده برای عنوان سئو</button></div> : null}{ai.analysis.rewritten_meta_description ? <div><b>متا:</b><p>{ai.analysis.rewritten_meta_description}</p><button type="button" className="secondary" onClick={() => update("meta_description", ai.analysis.rewritten_meta_description)}>استفاده برای توضیحات متا</button></div> : null}</section> : null}</> : <div className="aiEmpty"><span>✦</span><b>هنوز تحلیلی انجام نشده است</b><p>Ollama و مدل رایگان Qwen3 را روی ویندوز اجرا کنید و سپس تحلیل را بزنید. اگر سرویس در دسترس نباشد، تحلیل داخلی پایه نمایش داده می‌شود.</p></div>}</div> : null}
  </section>;
}

function AiList({ title, items, kind = "normal" }: { title: string; items?: string[]; kind?: "normal" | "good" | "bad" }) {
  return <section className={`aiList ${kind}`}><h5>{title}</h5>{items?.length ? items.map((item, index) => <p key={`${title}-${index}`}>• {item}</p>) : <small>موردی گزارش نشد.</small>}</section>;
}
