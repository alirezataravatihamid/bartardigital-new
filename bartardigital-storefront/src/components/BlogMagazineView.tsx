import Link from "next/link";
import { api } from "@/lib/api";
import { faDate } from "@/lib/format";
import { SmartImage } from "./SmartImage";
import { MagazineSearch } from "./MagazineSearch";
import { AuthorAvatar } from "./AuthorAvatar";
import { Icon } from "./Icon";
import { blogImage, blogImageAlt } from "@/lib/blog-media";

export interface BlogRouteFilter { q?: string; category?: string; tag?: string; }

export async function BlogMagazineView({ filter = {} }: { filter?: BlogRouteFilter }) {
  const query = new URLSearchParams();
  if (filter.q) query.set("q", filter.q);
  if (filter.category) query.set("category", filter.category);
  if (filter.tag) query.set("tag", filter.tag);
  query.set("per_page", "24");
  const [posts, categories, tags] = await Promise.all([
    api.posts(`?${query.toString()}`).catch(() => ({ data: [], meta: { total: 0 } })),
    api.terms("category").catch(() => ({ data: [] })),
    api.terms("tag").catch(() => ({ data: [] })),
  ]);
  const [lead, ...rest] = posts.data;
  const secondary = rest.slice(0, 4);
  const latest = rest.slice(4);
  const trending = [...posts.data].sort((a,b) => (b.views_count || 0) - (a.views_count || 0)).slice(0, 6);
  const authorName = (post: typeof lead) => post?.author?.name || "تحریریه برتر دیجیتال";

  return <div className="container page zoomitMagazine magazineV6">
    <header className="zoomitMasthead magazineV6Masthead"><div><span className="zoomitBrand">برتر<span>مگ</span></span><div><small>مجله فناوری و راهنمای خرید</small><h1>خبر دقیق، بررسی عمیق، انتخاب هوشمند</h1><p>تحریریه برتر دیجیتال؛ برای خرید بهتر و شناخت عمیق‌تر فناوری.</p></div></div><MagazineSearch initial={filter.q || ""}/></header>
    <nav className="zoomitTopics"><Link className={!filter.category && !filter.tag && !filter.q ? "active" : ""} href="/blog">صفحه اول</Link>{categories.data.slice(0,10).map(term => <Link className={filter.category===term.slug?"active":""} href={`/blog/category/${encodeURIComponent(term.slug)}`} key={term.slug}>{term.name}</Link>)}</nav>

    {lead ? <section className="zoomitLeadGrid magazineV6Lead"><Link className="zoomitLead" href={`/blog/${encodeURIComponent(lead.slug)}`}><SmartImage className="magLeadImage" src={blogImage(lead)} alt={blogImageAlt(lead)} eager/><div className="zoomitLeadShade"><span>{lead.type?.name || "ویژه"}</span><h2>{lead.title}</h2><p>{lead.excerpt}</p><div className="magLeadByline"><AuthorAvatar name={authorName(lead)} src={lead.author?.avatar_path} size="sm"/><b>{authorName(lead)}</b><small>{faDate(lead.published_at)} · {(lead.views_count || 0).toLocaleString("fa-IR")} بازدید</small></div></div></Link><div className="zoomitSecondary">{secondary.map(post => <Link href={`/blog/${encodeURIComponent(post.slug)}`} key={post.id}><SmartImage className="magSecondaryImage" src={blogImage(post)} alt={blogImageAlt(post)}/><div><small>{post.type?.name || "تازه‌ها"}</small><h3>{post.title}</h3><div className="storyAuthorMini"><AuthorAvatar name={authorName(post)} src={post.author?.avatar_path} size="sm"/><span>{authorName(post)}</span></div><span>{(post.reading_time_minutes || 1).toLocaleString("fa-IR")} دقیقه مطالعه</span></div></Link>)}</div></section> : null}

    <div className="zoomitContentGrid magazineV6Grid"><main><div className="zoomitSectionHead"><div><small>تازه‌ترین مطالب</small><h2>آخرین مطالب</h2></div><span>{(posts.meta?.total || posts.data.length).toLocaleString("fa-IR")} مطلب</span></div>{latest.length ? <div className="zoomitLatestList">{latest.map(post => <Link href={`/blog/${encodeURIComponent(post.slug)}`} key={post.id}><div className="zoomitLatestImage"><SmartImage src={blogImage(post)} alt={blogImageAlt(post)}/></div><div><span className="storyKicker">{post.type?.name || "مجله"}</span><h3>{post.title}</h3><p>{post.excerpt}</p><div className="latestStoryMeta"><AuthorAvatar name={authorName(post)} src={post.author?.avatar_path} size="sm"/><span><b>{authorName(post)}</b><small>{faDate(post.published_at)} · {(post.views_count || 0).toLocaleString("fa-IR")} بازدید · {(post.likes_count || 0).toLocaleString("fa-IR")} پسند</small></span></div></div></Link>)}</div> : lead ? null : <div className="emptyState"><h2>مجله آماده انتشار است</h2><p>اولین مطلب را از پنل مدیریت منتشر کنید.</p></div>}</main>
      <aside className="zoomitSidebar"><section><div className="zoomitSectionHead"><div><small>پربازدید</small><h3>پربازدیدهای امروز</h3></div></div><ol>{trending.map((post,index) => <li key={post.id}><b>{(index+1).toLocaleString("fa-IR")}</b><Link href={`/blog/${encodeURIComponent(post.slug)}`}>{post.title}<small><Icon name="eye"/>{(post.views_count || 0).toLocaleString("fa-IR")} بازدید</small></Link></li>)}</ol></section>{tags.data.length ? <section><h3>موضوعات داغ</h3><div className="magazineTags">{tags.data.slice(0,18).map(term => <Link className={filter.tag === term.slug ? "active" : ""} href={`/blog/tag/${encodeURIComponent(term.slug)}`} key={term.slug}>#{term.name}</Link>)}</div></section> : null}<section className="editorialPromise"><b>استاندارد تحریریه</b><p>نویسنده، آخرین ویرایش‌کننده، تاریخ انتشار و تاریخ بروزرسانی هر مقاله شفاف نمایش داده می‌شود.</p></section></aside>
    </div>
  </div>;
}
