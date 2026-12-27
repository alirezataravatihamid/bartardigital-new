import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BundlePromotions } from "@/components/BundlePromotions";
import { CompareButton } from "@/components/CompareButton";
import { Icon } from "@/components/Icon";
import { PriceHistoryChart } from "@/components/PriceHistoryChart";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductPurchase } from "@/components/ProductPurchase";
import { ProductQuestions } from "@/components/ProductQuestions";
import { ProductReviews } from "@/components/ProductReviews";
import { SmartImage } from "@/components/SmartImage";
import { WishlistButton } from "@/components/WishlistButton";
import { api } from "@/lib/api";
import { buildCatalogPath } from "@/lib/catalog-route";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const response = await api.product(slug).catch(() => null);
  if (!response) return {};

  const product = response.data;
  const directives = product.seo?.robots?.toLowerCase().split(/[ ,]+/) ?? [];
  return {
    title: product.seo?.title || product.name,
    description: product.seo?.description || product.short_description || undefined,
    alternates: { canonical: product.seo?.canonical_url || `/product/${encodeURIComponent(product.slug)}` },
    robots: directives.length ? {
      index: process.env.STOREFRONT_PREVIEW !== "1" && !directives.includes("noindex"),
      follow: !directives.includes("nofollow"),
    } : undefined,
    openGraph: {
      title: product.name,
      description: product.short_description || undefined,
      images: product.thumbnail_path ? [product.thumbnail_path] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const response = await api.product(slug).catch(() => null);
  if (!response) return notFound();

  const product = response.data;
  const images = [product.thumbnail_path, ...(product.gallery || [])].filter(Boolean) as string[];
  const relatedQuery = new URLSearchParams({ per_page: "10" });
  if (product.category?.slug) relatedQuery.set("category", product.category.slug);
  const [promotionResponse, related] = await Promise.all([
    api.productPromotions(product.id).catch(() => ({ data: [] })),
    api.products(`?${relatedQuery.toString()}`).catch(() => ({ data: [] })),
  ]);
  const relatedProducts = (related.data || []).filter((item) => item.id !== product.id).slice(0, 8);
  const specifications = Object.entries(product.specifications || {});
  const features = product.highlights?.length
    ? product.highlights
    : specifications.slice(0, 6).map(([key, value]) => `${key}: ${String(value)}`);
  const reviewHtml = product.expert_review || product.description || "";
  const priceHistory = product.price_history || [];
  const questionCount = product.questions?.length || product.questions_count || 0;

  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: images,
    description: product.short_description,
    sku: product.sku,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    aggregateRating: product.reviews_count
      ? {
          "@type": "AggregateRating",
          ratingValue: product.rating_average,
          reviewCount: product.reviews_count,
        }
      : undefined,
    offers: product.variants
      ?.flatMap((variant) => variant.offers || [])
      .filter((offer) => offer.is_active !== false)
      .map((offer) => ({
        "@type": "Offer",
        priceCurrency: "IRR",
        price: offer.price * 10,
        availability: offer.stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        seller: { "@type": "Organization", name: offer.seller?.name || "برتر دیجیتال" },
      })),
  };

  return (
    <div className="container page proProductPage marketProductPage">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />

      <nav className="proBreadcrumb" aria-label="مسیر صفحه">
        <Link href="/">خانه</Link>
        <Icon className="breadcrumbSep" name="arrow" />
        <Link href="/products">فروشگاه</Link>
        {product.category ? (
          <>
            <Icon className="breadcrumbSep" name="arrow" />
            <Link href={buildCatalogPath({ category: product.category.slug })}>{product.category.name}</Link>
          </>
        ) : null}
        <Icon className="breadcrumbSep" name="arrow" />
        <em>{product.name}</em>
      </nav>

      <section className="productHero productHeroV10 btReferenceProductLayout">
        <header className="marketProductHeading">
          <div className="productBrandLine">
            {product.brand?.logo_path ? (
              <SmartImage
                src={product.brand.logo_path}
                alt={product.brand.name}
              />
            ) : null}
            <Link href={product.brand ? buildCatalogPath({ brand: product.brand.slug }) : "/products"}>
              {product.brand?.name || "برتر دیجیتال"}
            </Link>
            {product.badge_text ? <b>{product.badge_text}</b> : null}
          </div>

          <h1>{product.name}</h1>
          {product.sku ? (
            <div className="productEnglishTitle"><span /><small>کد محصول: {product.sku}</small></div>
          ) : null}

          <div className="productEngagement productEngagementV10">
            <a href="#reviews">
              <Icon name="star" />
              {Number(product.rating_average || 0).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}
              <small>{(product.reviews_count || 0).toLocaleString("fa-IR")} دیدگاه</small>
            </a>
            <a href="#questions"><Icon name="info" />{questionCount.toLocaleString("fa-IR")} پرسش</a>
          </div>

        </header>
        <div className="productHeroGallery productGalleryColumnV10">
          <div className="productQuickActions productQuickActionsV10">
            <WishlistButton productId={product.id} />
            <CompareButton productId={product.id} />
          </div>
          <ProductGallery images={images} name={product.name} videos={product.video_urls} />
        </div>

        <div className="productHeroContent productInfoColumnV10 btReferenceProductInfo">
          {features.length ? (
            <section className="productKeyFeaturesV10">
              <header><h2>ویژگی‌های اصلی</h2></header>
              <ul>
                {features.slice(0, 6).map((feature) => (
                  <li key={feature}><i><Icon name="check" /></i><span>{feature}</span></li>
                ))}
              </ul>
              {product.short_description ? <p>{product.short_description}</p> : null}
              {specifications.length ? <a href="#specs">همه مشخصات <Icon name="arrow" /></a> : null}
            </section>
          ) : product.short_description ? <p className="productShortDescription">{product.short_description}</p> : null}

          <div className="productServiceCardsV10">
            <article>
              <Icon name="shield" />
              <span><b>وضعیت کالا</b><small>{product.authenticity === "used" ? "کارکرده و کارشناسی‌شده" : product.authenticity === "refurbished" ? "بازسازی‌شده" : product.authenticity === "non_original" ? "غیراصل با اعلام فروشنده" : "اصل و کنترل‌شده"}</small></span>
            </article>
            <article>
              <Icon name="return" />
              <span><b>مرجوعی</b><small>{product.return_policy || "طبق قوانین فروشگاه"}</small></span>
            </article>
            <article>
              <Icon name="truck" />
              <span><b>ارسال</b><small>زمان تحویل براساس مقصد</small></span>
            </article>
          </div>
        </div>

        <aside className="productBuyColumnV10 btReferenceProductPurchase">
          <ProductPurchase product={product} />
        </aside>
      </section>

      <BundlePromotions campaigns={promotionResponse.data} />

      <nav className="productStickyTabs" aria-label="بخش‌های محصول">
        {reviewHtml ? <a href="#review">نقد و بررسی</a> : null}
        {specifications.length ? <a href="#specs">مشخصات</a> : null}
        {priceHistory.length ? <a href="#price-history">نمودار قیمت</a> : null}
        <a href="#reviews">دیدگاه‌ها</a>
        <a href="#questions">پرسش‌ها</a>
      </nav>

      {reviewHtml ? (
        <section id="review" className="productContentSection">
          <header><h2>نقد و بررسی تخصصی</h2><span /></header>
          <div className="editorContent" dangerouslySetInnerHTML={{ __html: reviewHtml }} />
        </section>
      ) : null}

      {specifications.length ? (
        <section id="specs" className="productContentSection">
          <header><h2>مشخصات فنی</h2><span /></header>
          <div className="specTable">
            {specifications.map(([key, value]) => (
              <div key={key}><b>{key}</b><span>{Array.isArray(value) ? value.join("، ") : String(value)}</span></div>
            ))}
          </div>
        </section>
      ) : null}

      {priceHistory.length ? (
        <section id="price-history" className="productContentSection">
          <header><h2>نمودار تغییرات قیمت</h2><span /></header>
          <PriceHistoryChart points={priceHistory} />
        </section>
      ) : null}

      <section id="reviews" className="productContentSection">
        <header><h2>امتیاز و دیدگاه کاربران</h2><span /></header>
        <ProductReviews productId={product.id} enabled={product.allow_reviews !== false} />
      </section>

      <section id="questions" className="productContentSection">
        <header><h2>پرسش و پاسخ</h2><span /></header>
        <ProductQuestions productId={product.id} initial={product.questions || []} />
      </section>

      {product.faq?.length ? (
        <section className="productContentSection">
          <header><h2>پرسش‌های متداول</h2><span /></header>
          <div className="catalogFaq">
            {product.faq.map((item, index) => (
              <details key={index}>
                <summary>{item.question}</summary>
                <div dangerouslySetInnerHTML={{ __html: item.answer || "" }} />
              </details>
            ))}
          </div>
        </section>
      ) : null}

      {relatedProducts.length ? (
        <section className="relatedRail">
          <header className="legacySectionHead">
            <h2>کالاهای مشابه</h2>
            <span />
            <Link href={product.category ? buildCatalogPath({ category: product.category.slug }) : "/products"}>مشاهده همه</Link>
          </header>
          <div className="productRail">
            {relatedProducts.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
