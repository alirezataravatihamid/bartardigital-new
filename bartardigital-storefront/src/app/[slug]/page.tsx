import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { api } from "@/lib/api";
import { SmartImage } from "@/components/SmartImage";

interface CmsPageProps { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: CmsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const response = await api.page(slug).catch(() => null);
  if (!response) return {};
  const page = response.data;
  return {
    title: page.seo?.meta_title || page.title,
    description: page.seo?.meta_description || page.excerpt,
    alternates: { canonical: page.seo?.canonical_url },
    robots: { index: page.seo?.robots_index !== false, follow: page.seo?.robots_follow !== false },
    openGraph: {
      title: page.seo?.og_title || page.title,
      description: page.seo?.og_description || page.excerpt,
      images: page.seo?.og_image ? [page.seo.og_image] : undefined,
    },
  };
}

export default async function CmsPage({ params }: CmsPageProps) {
  const { slug } = await params;
  const response = await api.page(slug).catch(() => null);
  if (!response) notFound();
  const page = response.data;

  return (
    <main className="container page cmsPage">
      <header className="cmsPageHeader">
        <div className="breadcrumbs">خانه / {page.title}</div>
        <h1>{page.title}</h1>
        {page.excerpt ? <p className="lead">{page.excerpt}</p> : null}
      </header>
      {page.featured_media?.url ? <div className="articleCover imageCover"><SmartImage src={page.featured_media.url} alt={page.featured_media.alt || page.title}/></div> : null}
      <article className="articleBody panel" dangerouslySetInnerHTML={{ __html: page.content ?? "" }} />
    </main>
  );
}
