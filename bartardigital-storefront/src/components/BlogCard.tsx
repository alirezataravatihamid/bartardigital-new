import Link from "next/link";
import type { Content } from "@/types/api";
import { faDate } from "@/lib/format";
import { SmartImage } from "./SmartImage";
import { Icon } from "./Icon";
import { AuthorAvatar } from "./AuthorAvatar";
import { blogImage, blogImageAlt } from "@/lib/blog-media";

export function BlogCard({ post }: { post: Content }) {
  const author = post.author?.name || "تحریریه برتر دیجیتال";
  return <article className="blogCard editorialCard"><Link href={`/blog/${encodeURIComponent(post.slug)}`}>
    <div className="blogImage"><SmartImage src={blogImage(post)} alt={blogImageAlt(post)}/><span className="editorialKicker">{post.type?.name || "مجله"}</span></div>
    <div className="blogBody"><h3>{post.title}</h3><p>{post.excerpt}</p><div className="blogByline"><AuthorAvatar name={author} src={post.author?.avatar_path} size="sm"/><span><b>{author}</b><small>{faDate(post.published_at)} · {(post.reading_time_minutes || 1).toLocaleString("fa-IR")} دقیقه</small></span></div><div className="blogCardFooter"><span><Icon name="eye"/>{(post.views_count || 0).toLocaleString("fa-IR")}</span><span><Icon name="heart"/>{(post.likes_count || 0).toLocaleString("fa-IR")}</span><b>مطالعه <Icon name="arrow"/></b></div></div>
  </Link></article>;
}
