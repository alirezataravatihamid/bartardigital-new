import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BlogMagazineView } from "@/components/BlogMagazineView";

export const metadata: Metadata = { title: "مجله برتر دیجیتال | فناوری، بررسی و راهنمای خرید", description: "مجله تخصصی فناوری برتر دیجیتال؛ خبر، بررسی، آموزش و راهنمای خرید." };

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; tag?: string }> }) {
  const params = await searchParams;
  if (params.category) redirect(`/blog/category/${encodeURIComponent(params.category)}`);
  if (params.tag) redirect(`/blog/tag/${encodeURIComponent(params.tag)}`);
  if (params.q) redirect(`/blog/search/${encodeURIComponent(params.q)}`);
  return <BlogMagazineView />;
}
