import Link from "next/link";
import { api, type CatalogFacet, type CatalogLanding } from "@/lib/api";
import type { Paginated, Product } from "@/types/api";
import { ProductCard } from "./ProductCard";
import { CatalogRetryButton } from "./CatalogRetryButton";
import { CatalogPagination } from "./CatalogPagination";
import { CatalogFilters } from "./CatalogFilters";
import { buildCatalogPath, type CatalogRouteParams } from "@/lib/catalog-route";
import { Icon } from "./Icon";
import { SmartImage } from "./SmartImage";

const sorts = [
  ["newest", "جدیدترین"],
  ["popular", "پربازدیدترین"],
  ["rating", "بالاترین امتیاز"],
  ["price_asc", "ارزان‌ترین"],
  ["price_desc", "گران‌ترین"],
  ["discount", "بیشترین تخفیف"],
] as const;

async function landingFor(
  params: CatalogRouteParams,
): Promise<CatalogLanding | null> {
  if (params.category)
    return api
      .category(params.category)
      .then((response) => response.data)
      .catch(() => null);
  if (params.brand)
    return api
      .brand(params.brand)
      .then((response) => response.data)
      .catch(() => null);
  return null;
}

function queryString(params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  return query.size ? `?${query.toString()}` : "";
}

export async function CatalogView({ params }: { params: CatalogRouteParams }) {
  const brandsForApi = params.brands?.split("~").filter(Boolean).join(",");
  const productQuery = queryString({ ...params, brands: brandsForApi });
  const facetQuery = queryString({
    category: params.category,
    brand: params.brand,
    brands: brandsForApi,
    q: params.q,
  });

  const [productResult, categories, brands, landing, facetResponse] =
    await Promise.all([
      api
        .products(productQuery)
        .then((products) => ({ products, failed: false }))
        .catch((): { products: Paginated<Product>; failed: boolean } => ({
          products: {
            data: [],
            meta: { current_page: 1, last_page: 1, total: 0 },
          },
          failed: true,
        })),
      api.categories().catch(() => ({ data: [] })),
      api.brands().catch(() => ({ data: [] })),
      landingFor(params),
      api
        .productFacets(facetQuery)
        .catch(() => ({ data: { attributes: [] as CatalogFacet[] } })),
    ]);

  const { products, failed: productsFailed } = productResult;
  const topContent = landing?.seo_content_top || landing?.seo_content || null;
  const bottomContent = landing?.seo_content_bottom || null;
  const faq = (landing?.seo_faq || []).filter(
    (item) => item.question?.trim() && item.answer?.trim(),
  );
  const total = products.meta?.total ?? products.data.length;
  const currentSort = params.sort || "newest";
  const title =
    landing?.name ||
    (params.q ? `جستجو برای «${params.q}»` : "خرید کالای دیجیتال");

  return (
    <div className="container page catalogPage proCatalogPage marketCatalogPage">
      <nav className="proBreadcrumb">
        <Link href="/">خانه</Link>
        <span>/</span>
        <em>{title}</em>
      </nav>
      <div className="catalogHero">
        {landing?.image_path ? (
          <div><SmartImage src={landing.image_path} alt="" /></div>
        ) : null}
        <section>
          <h1>{title}</h1>
          {landing?.description ? <p>{landing.description}</p> : null}
        </section>
        <b>{productsFailed ? "—" : `${total.toLocaleString("fa-IR")} کالا`}</b>
      </div>
      {topContent ? (
        <section
          className="catalogSeoContent top"
          dangerouslySetInnerHTML={{ __html: topContent }}
        />
      ) : null}
      <div className="proCatalogLayout btReferenceCatalogLayout">
        <CatalogFilters
          categories={categories.data}
          brands={brands.data}
          facets={facetResponse.data.attributes}
          initial={params}
        />
        <section className="catalogResults btReferenceCatalogResults" aria-label="نتایج فروشگاه">
          <div className="catalogSort">
            <div>
              <Icon name="sort" />
              <b>مرتب‌سازی:</b>
              {sorts.map(([key, label]) => (
                <Link
                  className={currentSort === key ? "active" : ""}
                  aria-current={currentSort === key ? "true" : undefined}
                  href={buildCatalogPath({
                    ...params,
                    sort: key === "newest" ? undefined : key,
                    page: undefined,
                  })}
                  key={key}
                >
                  {label}
                </Link>
              ))}
            </div>
            <span>{total.toLocaleString("fa-IR")} کالا</span>
          </div>
          {productsFailed ? (
            <div className="emptyState" role="alert">
              <h2>دریافت محصولات انجام نشد</h2>
              <p>ارتباط با فروشگاه برقرار نشد. کمی بعد دوباره تلاش کنید.</p>
              <CatalogRetryButton />
            </div>
          ) : products.data.length ? (
            <div className="productGrid proProductGrid">
              {products.data.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="emptyState">
              <h2>کالایی پیدا نشد</h2>
              <p>فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید.</p>
              <Link className="primary" href="/products">
                حذف همه فیلترها
              </Link>
            </div>
          )}
          <CatalogPagination
            current={products.meta?.current_page ?? 1}
            total={products.meta?.last_page ?? 1}
            params={params}
          />
        </section>
      </div>
      {bottomContent ? (
        <section
          className="catalogSeoContent bottom"
          dangerouslySetInnerHTML={{ __html: bottomContent }}
        />
      ) : null}
      {faq.length ? (
        <section className="catalogFaq proFaq">
          <div className="sectionHead">
            <div>
              <h2>پرسش‌های متداول {landing?.name || "فروشگاه"}</h2>
            </div>
          </div>
          {faq.map((item, index) => (
            <details key={index}>
              <summary>{item.question}</summary>
              <div dangerouslySetInnerHTML={{ __html: item.answer || "" }} />
            </details>
          ))}
        </section>
      ) : null}
    </div>
  );
}
