import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api } from "@/lib/api";
import { faDate } from "@/lib/format";
import { CommentSection } from "@/components/blog/CommentSection";
import { ArticleToolbar, ReadingProgress } from "@/components/blog/ArticleToolbar";
import { BlogCard } from "@/components/BlogCard";
import { Icon } from "@/components/Icon";
import { SmartImage } from "@/components/SmartImage";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { blogImage, blogImageAlt } from "@/lib/blog-media";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PostPageProps { params: Promise<{ slug: string }> }
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://bartardigital.com";
const routeKey = (value: string) => {
  let current = value.trim();
  for (let i = 0; i < 3; i += 1) {
    try { const decoded = decodeURIComponent(current); if (decoded === current) break; current = decoded; } catch { break; }
  }
  return current.replace(/^\/+|\/+$/g, "").normalize("NFC");
};

const getPost = cache(async (slug: string) => {
  const normalized = routeKey(slug);
  try {
    return await api.post(normalized);
  } catch (directError) {
    // The public list is deliberately used as a resolver fallback. This makes Persian/encoded
    // slugs resilient to proxy/router encoding differences while keeping the canonical URL slug-based.
    const list = await api.posts("?per_page=50").catch(() => null);
    const match = list?.data?.find((item) => routeKey(item.slug) === normalized || routeKey(item.id) === normalized);
    if (match?.id) return api.post(match.id);
    throw directError;
  }
});

function absoluteAssetUrl(value?: string | null) {
  if (!value) return undefined;
  try { return new URL(value, siteUrl).toString(); } catch { return undefined; }
}

function articleDocument(source = "") {
  const toc: Array<{ id: string; title: string; level: 2 | 3 }> = [];
  let index = 0;
  const withHeadings = source.replace(/<(h2|h3)([^>]*)>([\s\S]*?)<\/\1>/gi, (full, tag: string, attrs: string, inner: string) => {
    index += 1; const idMatch = attrs.match(/\sid=["']([^"']+)["']/i); const id = idMatch?.[1] || `section-${index}`;
    const title = inner.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
    if (title) toc.push({ id, title, level: tag.toLowerCase() === "h3" ? 3 : 2 });
    return idMatch ? full : `<${tag}${attrs} id="${id}">${inner}</${tag}>`;
  });
  const html = withHeadings.replace(/<img\b([^>]*)>/gi, (full, attrs: string) => {
    const loading = /\sloading=/i.test(attrs) ? "" : ' loading="lazy"';
    const decoding = /\sdecoding=/i.test(attrs) ? "" : ' decoding="async"';
    return `<img${attrs}${loading}${decoding}>`;
  });
  return { html, toc };
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params; const response = await getPost(slug).catch(() => null); if (!response) return {};
  const post = response.data; const seo = post.seo; const canonical = seo?.canonical_url || `${siteUrl}/blog/${post.slug}`;
  const shareImage = absoluteAssetUrl(seo?.og_image || blogImage(post));
  const authorName = post.author?.name || "تحریریه برتر دیجیتال";
  return {
    title: seo?.meta_title || post.title,
    description: seo?.meta_description || post.excerpt,
    authors: [{ name: authorName }],
    creator: authorName,
    publisher: "برتر دیجیتال",
    alternates: { canonical },
    robots: { index: seo?.robots_index !== false, follow: seo?.robots_follow !== false },
    openGraph: {
      title: seo?.og_title || post.title,
      description: seo?.og_description || post.excerpt,
      images: shareImage ? [{ url: shareImage, alt: blogImageAlt(post) }] : undefined,
      type: "article",
      url: canonical,
      publishedTime: post.published_at,
      modifiedTime: post.last_editor?.edited_at || post.updated_at || post.published_at,
      authors: [authorName],
      section: post.type?.name || "مجله",
      tags: post.terms?.map((term) => term.name).slice(0, 8),
    },
    twitter: { card: "summary_large_image", title: seo?.og_title || post.title, description: seo?.og_description || post.excerpt, images: shareImage ? [shareImage] : undefined },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params; const response = await getPost(slug).catch(() => null); if (!response) return notFound();
  const post = response.data; const { html, toc } = articleDocument(post.content ?? ""); const canonical = post.seo?.canonical_url || `${siteUrl}/blog/${post.slug}`;
  const categories = post.terms?.filter((term) => term.taxonomy === "category") || [];
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": post.type?.key === "news" ? "NewsArticle" : "Article",
    headline: post.title,
    description: post.excerpt,
    image: absoluteAssetUrl(blogImage(post)) ? [absoluteAssetUrl(blogImage(post))] : undefined,
    datePublished: post.published_at,
    dateModified: post.last_editor?.edited_at || post.updated_at || post.published_at,
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    author: { "@type": "Person", name: post.author?.name || "تحریریه برتر دیجیتال", image: absoluteAssetUrl(post.author?.avatar_path), jobTitle: post.author?.editorial_title || undefined, description: post.author?.editorial_bio || undefined },
    editor: post.last_editor?.name ? { "@type": "Person", name: post.last_editor.name, image: absoluteAssetUrl(post.last_editor.avatar_path), jobTitle: post.last_editor.editorial_title || undefined } : undefined,
    publisher: { "@type": "Organization", name: "برتر دیجیتال", url: siteUrl, logo: { "@type": "ImageObject", url: `${siteUrl}/icon.svg` } },
    isAccessibleForFree: true,
  };
  const breadcrumbSchema = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "خانه", item: siteUrl }, { "@type": "ListItem", position: 2, name: "مجله", item: `${siteUrl}/blog` }, { "@type": "ListItem", position: 3, name: post.title, item: canonical }] };

  return <>
    <ReadingProgress />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, "\\u003c") }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, "\\u003c") }} />
    <article className="article container magazineArticle">
      <header className="articleHero">
        <nav className="articleBreadcrumb"><Link href="/">خانه</Link><Icon className="breadcrumbSep" name="arrow"/><Link href="/blog">مجله</Link>{categories[0] ? <><Icon className="breadcrumbSep" name="arrow"/><Link href={`/blog/category/${encodeURIComponent(categories[0].slug)}`}>{categories[0].name}</Link></> : null}</nav>
        <div className="articleTypeLine"><span>{post.type?.name || "مقاله"}</span>{categories.slice(0, 2).map((term) => <Link key={term.slug} href={`/blog/category/${encodeURIComponent(term.slug)}`}>{term.name}</Link>)}</div>
        <h1>{post.title}</h1><p className="lead">{post.excerpt}</p>
        <div className="articleIdentity"><div className="articleAuthor"><AuthorAvatar name={post.author?.name || "تیم تحریریه برتر دیجیتال"} src={post.author?.avatar_path} size="md"/><span><small>{post.author?.editorial_title || "نویسنده"}</small><b>{post.author?.name || "تیم تحریریه برتر دیجیتال"}</b></span></div><div className="articleMeta"><span><Icon name="calendar"/><time dateTime={post.published_at}>{faDate(post.published_at)}</time></span><span><Icon name="clock"/>{(post.reading_time_minutes || 1).toLocaleString("fa-IR")} دقیقه</span><span><Icon name="eye"/>{(post.views_count || 0).toLocaleString("fa-IR")} بازدید</span>{post.updated_at ? <span><Icon name="refresh"/>بروزرسانی <time dateTime={post.updated_at}>{faDate(post.updated_at)}</time></span> : null}</div></div>
        <ArticleToolbar title={post.title} slug={post.slug} initialLikes={post.likes_count || 0} />
      </header>

      <figure className="articleCover imageCover"><SmartImage src={blogImage(post)} alt={blogImageAlt(post)} eager/><figcaption>{blogImageAlt(post)}</figcaption></figure>

      <div className="articleLayout magazineArticleLayout">
        <div className="articleBody" dangerouslySetInnerHTML={{ __html: html }} />
        <aside className="toc magazineToc"><b>در این مطلب</b>{toc.length ? <nav>{toc.map((item) => <a key={item.id} className={item.level === 3 ? "sub" : ""} href={`#${item.id}`}>{item.title}</a>)}</nav> : <p>این مطلب بخش‌بندی جداگانه ندارد.</p>}<hr/><span>نویسنده: {post.author?.name || "تیم تحریریه"}</span><span>آخرین ویرایش: {post.last_editor?.name || post.author?.name || "تحریریه"}</span><span>بروزرسانی: {faDate(post.updated_at || post.published_at)}</span></aside>
      </div>

      <section className="authorBox magazineAuthor articlePeople"><div className="articlePerson"><AuthorAvatar name={post.author?.name || "تیم تحریریه برتر دیجیتال"} src={post.author?.avatar_path} size="lg"/><p><small>{post.author?.editorial_title || "نویسنده مطلب"}</small><b>{post.author?.name || "تیم تحریریه برتر دیجیتال"}</b><span>{post.author?.editorial_bio || "تحریریه برتر دیجیتال با تمرکز بر بررسی فنی، تجربه واقعی و راهنمای خرید محتوای تخصصی تولید می‌کند."}</span></p></div><div className="articlePerson editorPerson"><AuthorAvatar name={post.last_editor?.name || post.author?.name || "تحریریه"} src={post.last_editor?.avatar_path || post.author?.avatar_path} size="md"/><p><small>آخرین ویرایش توسط</small><b>{post.last_editor?.name || post.author?.name || "تحریریه برتر دیجیتال"}</b>{post.last_editor?.editorial_title ? <em>{post.last_editor.editorial_title}</em> : null}<span>{faDate(post.last_editor?.edited_at || post.updated_at || post.published_at)}</span></p></div></section>

      {post.related?.length ? <section className="relatedStories"><div className="magazineSectionTitle"><div><small>مطالب مرتبط</small><h2>مطالب مرتبط</h2></div><Link href="/blog">مشاهده مجله <Icon name="arrow"/></Link></div><div className="blogGrid magazineGrid">{post.related.slice(0, 4).map((item) => <BlogCard key={item.id} post={item} />)}</div></section> : null}
      {post.comment_status === "open" ? <CommentSection contentId={post.id} /> : null}
    </article>
  </>;
}
