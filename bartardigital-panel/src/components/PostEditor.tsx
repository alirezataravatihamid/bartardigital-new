"use client";

import { useEffect, useState } from "react";
import { api, taxonomies, type MediaRow, type TaxonomyRow } from "@/lib/api";
import { MediaLibraryInline } from "./MediaLibraryInline";
import { RichEditor } from "./RichEditor";
import { SeoPanel, type SeoFormValue } from "./SeoPanel";
import { PersianDateTimePicker } from "@/components/PersianDateTimePicker";

interface ContentType { id: string; key: string; name: string; }
interface ContentTypeResponse { data: ContentType[]; }
interface ContentDetail {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content?: string | null;
  status: string;
  scheduled_for?: string | null;
  type?: ContentType | null;
  featured_media?: { id: string; url: string; alt?: string | null } | null;
  seo?: SeoFormValue;
  terms?: Array<{ id: string; taxonomy?: string; name?: string; slug?: string }>;
}

function createSlug(value: string): string {
  return value.trim().replace(/\s+/g, "-").replace(/[^\p{L}\p{N}-]/gu, "").toLowerCase();
}

export function PostEditor({ contentTypeKey = "post", contentId }: { contentTypeKey?: "post" | "page"; contentId?: string }) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("draft");
  const [scheduledFor, setScheduledFor] = useState("");
  const [typeId, setTypeId] = useState("");
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [taxonomyRows, setTaxonomyRows] = useState<TaxonomyRow[]>([]);
  const [selectedTerms, setSelectedTerms] = useState<string[]>([]);
  const [featuredMedia, setFeaturedMedia] = useState<{ id: string; url: string; alt?: string | null } | null>(null);
  const [showFeaturedLibrary, setShowFeaturedLibrary] = useState(false);
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [seo, setSeo] = useState<SeoFormValue>({ robots_index: true, robots_follow: true, schema_type: contentTypeKey === "page" ? "WebPage" : "Article" });

  useEffect(() => {
    Promise.all([
      api<ContentTypeResponse>("/admin/content-types"),
      contentId ? api<{ data: ContentDetail }>(`/admin/contents/${contentId}`) : Promise.resolve(null),
      taxonomies(),
    ]).then(([typesResponse, detailResponse, taxonomyResponse]) => {
      setTaxonomyRows(taxonomyResponse.filter((taxonomy) => ["category", "tag", "topic"].includes(taxonomy.key)));
      setContentTypes(typesResponse.data);
      const selectedType = typesResponse.data.find((type) => type.key === contentTypeKey);
      if (selectedType) setTypeId(selectedType.id);
      if (detailResponse?.data) {
        const item = detailResponse.data;
        setTitle(item.title);
        setSlug(item.slug);
        setSlugTouched(true);
        setExcerpt(item.excerpt || "");
        setContent(item.content || "");
        setStatus(item.status);
        setScheduledFor(item.scheduled_for?.slice(0, 16) || "");
        if (item.type?.id) setTypeId(item.type.id);
        if (item.featured_media) setFeaturedMedia({ id: item.featured_media.id, url: item.featured_media.url, alt: item.featured_media.alt });
        if (item.seo) setSeo(item.seo);
        setSelectedTerms(item.terms?.map((term) => term.id) || []);
      }
    }).catch(() => setMessage("دریافت اطلاعات ویرایشگر ناموفق بود."));
  }, [contentId, contentTypeKey]);

  function useFeatured(items: MediaRow[]) {
    const media = items[0];
    if (!media) return;
    setFeaturedMedia({ id: media.id, url: media.url, alt: media.alt_text });
    setSeo((current) => ({ ...current, og_image: media.url, twitter_image: media.url }));
    setShowFeaturedLibrary(false);
    setMessage("تصویر شاخص از کتابخانه انتخاب شد.");
  }

  async function save(): Promise<void> {
    if (!typeId || !title.trim() || !slug.trim()) { setMessage("عنوان، نامک و نوع محتوا الزامی است."); return; }
    if (status === "scheduled" && !scheduledFor) { setMessage("برای انتشار زمان‌بندی‌شده، تاریخ انتشار را انتخاب کنید."); return; }
    setIsSaving(true);
    setMessage("");
    try {
      const payload = {
        content_type_id: typeId,
        title,
        slug,
        excerpt: excerpt || null,
        content: content || null,
        status,
        visibility: "public",
        comment_status: contentTypeKey === "post" ? "open" : "closed",
        scheduled_for: status === "scheduled" ? scheduledFor : null,
        featured_media_id: featuredMedia?.id || null,
        term_taxonomy_ids: selectedTerms,
        seo,
      };
      await api(contentId ? `/admin/contents/${contentId}` : "/admin/contents", { method: contentId ? "PUT" : "POST", body: JSON.stringify(payload) });
      setMessage(contentId ? "محتوا به‌روزرسانی شد." : "محتوا با موفقیت ذخیره شد.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ذخیره محتوا ناموفق بود.");
    } finally {
      setIsSaving(false);
    }
  }

  const singular = contentTypeKey === "page" ? "برگه" : "نوشته";

  return <div className="editorGrid enterprisePostEditor">
    <section className="editorMain">
      <section className="editorSection contentIdentitySection">
        <header><div><small>مشخصات محتوا</small><h2>مشخصات {singular}</h2><p>عنوان، URL و خلاصه‌ای که در فهرست‌ها نمایش داده می‌شود.</p></div></header>
        <input className="titleInput" placeholder={`عنوان ${singular} را وارد کنید`} value={title} onChange={(event) => { const value = event.target.value; setTitle(value); if (!slugTouched) setSlug(createSlug(value)); }} />
        <div className="permalink">نامک:<input dir="ltr" value={slug} onChange={(event) => { setSlugTouched(true); setSlug(event.target.value); }} /></div>
        <label>خلاصه محتوا<textarea className="excerpt" rows={5} placeholder="خلاصه کوتاه و جذاب برای کارت مقاله و متا" value={excerpt} onChange={(event) => setExcerpt(event.target.value)} /></label>
      </section>

      <RichEditor value={content} onChange={setContent} minHeight={620} label={`محتوای ${singular}`} />
      <SeoPanel title={title} slug={slug} content={content} seo={seo} onChange={setSeo} />
    </section>

    <aside className="publishBox enterprisePublishBox">
      <div className="stickyPublishContent">
        <h3>انتشار</h3>
        <label>نوع محتوا<select value={typeId} onChange={(event) => setTypeId(event.target.value)}>{contentTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></label>
        <label>وضعیت<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="draft">پیش‌نویس</option><option value="pending_review">در انتظار بررسی</option><option value="published">انتشار</option><option value="scheduled">زمان‌بندی</option><option value="archived">بایگانی</option></select></label>
        {status === "scheduled" ? <label>زمان انتشار<PersianDateTimePicker value={scheduledFor} onChange={setScheduledFor} /></label> : null}
        <button className="save" disabled={isSaving} onClick={save} type="button">{isSaving ? "در حال ذخیره…" : `ذخیره ${singular}`}</button>
        {message ? <p role="status" className="formNotice">{message}</p> : null}

        <hr />
        <div className="sectionTitleRow"><h3>تصویر شاخص</h3>{featuredMedia ? <button type="button" className="textButton dangerAction" onClick={() => setFeaturedMedia(null)}>حذف</button> : null}</div>
        {featuredMedia ? <img loading="lazy" decoding="async" className="featuredPreview" src={featuredMedia.url} alt={featuredMedia.alt || title} /> : <div className="featuredPlaceholder">هنوز تصویر شاخص انتخاب نشده است.</div>}
        <button type="button" className="secondary" onClick={() => setShowFeaturedLibrary((current) => !current)}>{showFeaturedLibrary ? "بستن کتابخانه" : "انتخاب از کتابخانه رسانه"}</button>

        {contentTypeKey === "post" ? <><hr /><h3>دسته‌ها و برچسب‌ها</h3>{taxonomyRows.map((taxonomy) => <fieldset className="taxonomyPicker" key={taxonomy.id}><legend>{taxonomy.name}</legend>{taxonomy.terms.length ? taxonomy.terms.map((term) => <label className="checkRow" key={term.id}><input type="checkbox" checked={selectedTerms.includes(term.id)} onChange={(event) => setSelectedTerms((current) => event.target.checked ? [...new Set([...current, term.id])] : current.filter((id) => id !== term.id))} />{term.term.name}</label>) : <small>هنوز عبارتی ثبت نشده است.</small>}</fieldset>)}</> : null}
      </div>
    </aside>

    {showFeaturedLibrary ? <div className="editorGridFull"><MediaLibraryInline selectedUrls={featuredMedia ? [featuredMedia.url] : []} onUse={useFeatured} /></div> : null}
  </div>;
}
