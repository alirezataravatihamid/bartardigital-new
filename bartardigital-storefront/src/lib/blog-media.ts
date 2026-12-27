import type { Content } from "@/types/api";

const typeFallback: Record<string, string> = {
  news: "/theme/img/banners/bartar-about-2.jpg",
  review: "/theme/img/banners/bartar-about-3.jpg",
  "buying-guide": "/theme/img/banners/bartar-about-4.jpg",
  tutorial: "/theme/img/banners/bartar-about-5.jpg",
  post: "/theme/img/banners/bartar-about-1.jpg",
};

export function blogImage(post?: Partial<Content> | null): string {
  const explicit = post?.featured_media?.url?.trim();
  if (explicit) return explicit;
  const category = post?.terms?.find((term) => term.taxonomy === "category")?.slug;
  if (category === "technology-news") return "/theme/img/banners/bartar-about-2.jpg";
  if (category === "expert-review") return "/theme/img/banners/bartar-about-3.jpg";
  if (category === "buying-guide") return "/theme/img/banners/bartar-about-4.jpg";
  if (category === "tutorial") return "/theme/img/banners/bartar-about-5.jpg";
  return typeFallback[post?.type?.key || "post"] || "/theme/img/banners/bartar-about-1.jpg";
}

export function blogImageAlt(post?: Partial<Content> | null): string {
  return post?.featured_media?.alt?.trim() || post?.title?.trim() || "مجله برتر دیجیتال";
}
