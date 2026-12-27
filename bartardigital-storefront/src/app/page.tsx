import { cookies } from "next/headers";
import Link from "next/link";
import { api, type ExpressDeliveryPayload } from "@/lib/api";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { BlogCard } from "@/components/BlogCard";
import { HomeBartarStory } from "@/components/HomeBartarStory";
import { Icon, type IconName } from "@/components/Icon";
import { StoreHero } from "@/components/StoreHero";
import { ProductRailScroller } from "@/components/ProductRailScroller";
import { ProductCard } from "@/components/ProductCard";
import { SaleCountdown } from "@/components/SaleCountdown";
import { SmartImage } from "@/components/SmartImage";
import { blogImage, blogImageAlt } from "@/lib/blog-media";
import { buildCatalogPath } from "@/lib/catalog-route";
import type { Product } from "@/types/api";

const asset = (path: string) => `/theme/img/${path}`;

const brandLogoAssets: Record<string, string> = {
  "anker": asset("brands/anker.webp"),
  "apple": asset("brands/apple.webp"),
  "asus": asset("brands/asus.webp"),
  "harman-kardon": asset("brands/harman-kardon.webp"),
  "honor": asset("brands/honor.webp"),
  "huawei": asset("brands/huawei.webp"),
  "jbl": asset("brands/jbl.webp"),
  "lenovo": asset("brands/lenovo.webp"),
  "motorola": asset("brands/motorola.webp"),
  "nokia": asset("brands/nokia.webp"),
  "nothing": asset("brands/nothing.webp"),
  "realme": asset("brands/realme.webp"),
  "samsung": asset("brands/samsung.webp"),
  "sony": asset("brands/sony.webp"),
  "xiaomi": asset("brands/xiaomi.webp"),
  redmi: asset("brands/xiaomi.webp"),
};

type TitleLineProps = {
  title: string;
  href?: string;
  description?: string;
};

function TitleLine({ title, href, description }: TitleLineProps) {
  return (
    <header className="btLineTitle btLineTitleV4 homeTitleV6">
      <div>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {href ? (
        <Link href={href}>
          مشاهده همه <Icon name="arrow" />
        </Link>
      ) : null}
    </header>
  );
}

function ProductRail({
  title,
  products,
  href = "/products",
  description,
  className = "",
}: {
  title: string;
  products: Product[];
  href?: string;
  description?: string;
  className?: string;
}) {
  if (!products.length) return null;

  return (
    <section className={`btSectionBox btProductRailSection btProductRailV4 homeRailV6 ${className}`}>
      <TitleLine title={title} href={href} description={description} />
      <ProductRailScroller label={title}>
        {products.slice(0, 8).map((product) => (
          <ProductCard key={product.id} product={product} variant="home" />
        ))}
      </ProductRailScroller>
    </section>
  );
}

function BannerPair({
  first,
  second,
  firstHref = "/products",
  secondHref = "/products",
  firstAlt,
  secondAlt,
}: {
  first: string;
  second: string;
  firstHref?: string;
  secondHref?: string;
  firstAlt: string;
  secondAlt: string;
}) {
  return (
    <section className="btBannerPair btBannerPairV4 homeBannerV6">
      <Link href={firstHref}>
        <SmartImage src={asset(first)} alt={firstAlt} />
      </Link>
      <Link href={secondHref}>
        <SmartImage src={asset(second)} alt={secondAlt} />
      </Link>
    </section>
  );
}

const categoryFallback: ReadonlyArray<readonly [string, string, IconName]> = [
  ["موبایل", buildCatalogPath({ category: "mobile" }), "mobile"],
  ["لپ‌تاپ", buildCatalogPath({ category: "laptop" }), "laptop"],
  ["تبلت", buildCatalogPath({ category: "tablet" }), "tablet"],
  ["ساعت هوشمند", buildCatalogPath({ category: "smart-watch" }), "watch"],
  ["هدفون و هندزفری", buildCatalogPath({ category: "headphone" }), "headphones"],
  ["تلویزیون", buildCatalogPath({ category: "television" }), "tv"],
  ["کنسول بازی", buildCatalogPath({ category: "gaming" }), "gamepad"],
  ["لوازم جانبی", buildCatalogPath({ category: "accessories" }), "plug"],
];

const categoryFallbackSlugs: Partial<Record<IconName, string>> = {
  watch: "smart-watch",
  headphones: "headphone",
  tv: "television",
  gamepad: "gaming",
  plug: "accessories",
};

const categoryVisuals: Record<string, string> = {
  mobile: asset("category-showcase/mobile.webp"),
  laptop: asset("category-showcase/laptop.webp"),
  tablet: asset("category-showcase/tablet.webp"),
  "smart-watch": asset("category-showcase/smart-watch.webp"),
  headphone: asset("category-showcase/headphones.webp"),
  television: asset("category-showcase/television.webp"),
  gaming: asset("category-showcase/gaming.webp"),
  accessories: asset("category-showcase/accessories.webp"),
  speaker: asset("category-showcase/speaker.webp"),
};

const categoryVisualFallbacks = [
  "category-showcase/mobile.webp",
  "category-showcase/laptop.webp",
  "category-showcase/tablet.webp",
  "category-showcase/smart-watch.webp",
  "category-showcase/headphones.webp",
  "category-showcase/television.webp",
  "category-showcase/gaming.webp",
  "category-showcase/accessories.webp",
] as const;

function categoryVisual(slug: string, index: number) {
  return (
    categoryVisuals[slug.toLocaleLowerCase()] ||
    asset(categoryVisualFallbacks[index % categoryVisualFallbacks.length])
  );
}

function decodeCookie(value?: string) {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function Home() {
  const cookieStore = await cookies();
  const selectedProvince = decodeCookie(cookieStore.get("bd_province")?.value);
  const selectedCity = decodeCookie(cookieStore.get("bd_city")?.value);
  const safeProducts = async (query: string) =>
    api.products(query).catch(() => ({ data: [], meta: { total: 0 } }));

  const [
    mobileProducts,
    usedProducts,
    accessoryProducts,
    sale,
    posts,
    categories,
    brands,
    reviews,
    experience,
  ] = await Promise.all([
    safeProducts("?per_page=8&category=mobile&condition=original&sort=newest"),
    safeProducts("?per_page=8&condition=used&sort=newest"),
    safeProducts("?per_page=8&category=accessories&sort=popular"),
    safeProducts("?per_page=8&sale=1&sort=discount"),
    api.posts("?per_page=8").catch(() => ({ data: [], meta: { total: 0 } })),
    api.categories().catch(() => ({ data: [] })),
    api.brands().catch(() => ({ data: [] })),
    api
      .reviews("?per_page=6&sort=newest")
      .catch(() => ({ data: [], meta: { total: 0 } })),
    api.storeExperience().catch(() => null),
  ]);

  const emptyExpress: ExpressDeliveryPayload = {
    data: { available: false, products: [] },
  };
  const expressDelivery: ExpressDeliveryPayload = selectedCity
    ? await api
        .expressDelivery3h(selectedProvince, selectedCity)
        .catch(() => emptyExpress)
    : emptyExpress;

  const hot = sale.data;
  const phones = mobileProducts.data;
  const used = usedProducts.data;
  const accessories = accessoryProducts.data;
  const topCategories = (categories.data || [])
    .filter((row) => !row.parent_id)
    .slice(0, 10);
  const brandRows = (brands.data || []).slice(0, 16);
  const dealEndsAt = hot
    .filter((product) => product.sale_countdown_enabled)
    .map((product) => product.sale_ends_at)
    .find((date): date is string => Boolean(date));
  const leadPost = posts.data?.[0];
  const trust = [
    ["shield", "ضمانت اصالت", "کنترل اصالت و فروشنده"],
    ["refresh", "بازگشت آسان", "فرآیند شفاف مرجوعی"],
    ["truck", "ارسال قابل پیگیری", "زمان تحویل براساس شهر"],
    ["check", "خرید مطمئن", "پرداخت و پشتیبانی امن"],
  ] as const;

  return (
    <div className="btHome btHomeV4 homeV6">
      <div className="container btHomeStack">
        <h1 className="storeHomeTitle">فروشگاه برتر دیجیتال</h1>
        <StoreHero />

        <section className="btCategoryBlock btCategoryBlockV4 homeCategoryV6">
          <TitleLine title="دسته‌بندی‌های محبوب" href="/products" />
          <div className="btCategoryGrid">
            {topCategories.length
              ? topCategories.map((category, index) => (
                  <Link
                    href={buildCatalogPath({ category: category.slug })}
                    key={category.id}
                  >
                    <i>
                      <SmartImage
                        src={categoryVisual(category.slug, index)}
                        alt={category.name}
                        eager={false}
                      />
                    </i>
                    <span>{category.name}</span>
                  </Link>
                ))
              : categoryFallback.map(([label, href, icon], index) => (
                <Link href={href} key={label}>
                  <i>
                    <SmartImage
                      src={categoryVisual(categoryFallbackSlugs[icon] || icon, index)}
                      alt={label}
                      eager={false}
                    />
                  </i>
                  <span>{label}</span>
                </Link>
                ))}
          </div>
        </section>

        <ProductRail
          title="جدیدترین گوشی‌ها"
          products={phones}
          href={buildCatalogPath({ category: "mobile" })}
          className="homeNewestPhones"
        />

        {hot.length ? (
          <section className="amazingV4 amazingV6 homeSpecialOffer">
            <header className="homeOfferCampaign">
              <div className="homeOfferIdentity">
                <span className="amazingSpark"><Icon name="flash" /></span>
                <div>
                  <small>فروش ویژه امروز</small>
                  <h2>فرصت‌های شگفت‌انگیز</h2>
                  <p>انتخاب‌های محدود با قیمت‌های ویژه؛ تا پایان موجودی</p>
                </div>
              </div>
              <div className="homeOfferUrgency">
                {dealEndsAt ? (
                  <SaleCountdown
                    endsAt={dealEndsAt}
                    expiredLabel="زمان این پیشنهاد به پایان رسید"
                  />
                ) : (
                  <span className="dealLiveBadge">پیشنهادهای امروز فعال است</span>
                )}
              </div>
              <Link className="homeOfferCta" href="/special">
                مشاهده همه پیشنهادها <Icon name="arrow" />
              </Link>
            </header>
            <ProductRailScroller label="پیشنهاد شگفت‌انگیز" className="homeOfferRail">
              {hot.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} variant="home" />
              ))}
            </ProductRailScroller>
          </section>
        ) : null}

        {expressDelivery.data.available &&
        expressDelivery.data.products?.length ? (
          <section className="express3hSection">
            <header>
              <div className="express3hTitle">
                <span>
                  <Icon name="truck" />
                </span>
                <div>
                  <small>{selectedCity}</small>
                  <h2>{expressDelivery.data.title || "ارسال ۳ ساعته"}</h2>
                  <p>
                    {expressDelivery.data.subtitle ||
                      `کالاهای آماده ارسال سریع در ${selectedCity}`}
                  </p>
                </div>
              </div>
              <Link href="/products">
                مشاهده همه <Icon name="arrow" />
              </Link>
            </header>
            <div className="express3hRail">
              {expressDelivery.data.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ) : null}

        <BannerPair
          first="banners/home-banners/LeftProductBanner-airpods.webp"
          second="banners/home-banners/karkardeh.webp"
          firstHref={buildCatalogPath({ q: "AirPods" })}
          secondHref="/used"
          firstAlt="ایرپاد اپل"
          secondAlt="گوشی‌های کارکرده پرفروش"
        />
        <ProductRail
          title="انتخاب‌های اقتصادی و کارکرده"
          products={used}
          href="/used"
        />

        <BannerPair
          first="banners/home-banners/harmankardon5.webp"
          second="banners/home-banners/ps5-ps4.webp"
          firstHref={buildCatalogPath({ q: "هارمن" })}
          secondHref={buildCatalogPath({ category: "gaming" })}
          firstAlt="هارمن کاردن"
          secondAlt="کنسول پلی‌استیشن"
        />
        <ProductRail
          title="لوازم جانبی پرفروش"
          products={accessories}
          href={buildCatalogPath({ category: "accessories" })}
        />

        <section className="homeTrustBar homeTrustV6">
          {trust.map(([icon, title, text]) => (
            <article key={title}>
              <i><Icon name={icon} /></i>
              <span><b>{title}</b><small>{text}</small></span>
            </article>
          ))}
        </section>

        {brandRows.length ? (
          <section className="btSectionBox btBrandSection btBrandSectionV4 homeBrandsV6">
            <TitleLine title="برندهای محبوب" />
            <div className="btBrandRail">
              {brandRows.map((brand) => (
                <Link
                  className="btBrandFeature"
                  href={buildCatalogPath({ brand: brand.slug })}
                  key={brand.id}
                >
                  <span className="btBrandFeatureVisual">
                    {brand.logo_path || brandLogoAssets[brand.slug.toLocaleLowerCase()] ? (
                      <SmartImage
                        src={brand.logo_path || brandLogoAssets[brand.slug.toLocaleLowerCase()]}
                        alt=""
                      />
                    ) : <b aria-hidden="true">{brand.name.slice(0, 2)}</b>}
                  </span>
                  <span className="btBrandFeatureCaption">
                    <b>{brand.name}</b>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {posts.data?.length ? (
          <section className="homeMagazinePreview homeMagazineV6">
            <TitleLine title="مجله برتر دیجیتال" href="/blog" />
            <div className="homeMagazineGrid">
              {leadPost ? (
                <Link
                  className="homeMagazineLead"
                  href={`/blog/${encodeURIComponent(leadPost.slug)}`}
                >
                  <SmartImage
                    src={blogImage(leadPost)}
                    alt={blogImageAlt(leadPost)}
                  />
                  <div>
                    <small>{leadPost.type?.name || "مجله"}</small>
                    <h3>{leadPost.title}</h3>
                    <p>{leadPost.excerpt}</p>
                    <div className="homeLeadAuthor">
                      <AuthorAvatar
                        name={leadPost.author?.name || "تحریریه برتر دیجیتال"}
                        src={leadPost.author?.avatar_path}
                        size="sm"
                      />
                      <span>
                        <b>{leadPost.author?.name || "تحریریه برتر دیجیتال"}</b>
                        <small>
                          {(leadPost.views_count || 0).toLocaleString("fa-IR")}{" "}
                          بازدید ·{" "}
                          {(leadPost.reading_time_minutes || 1).toLocaleString(
                            "fa-IR",
                          )}{" "}
                          دقیقه
                        </small>
                      </span>
                    </div>
                  </div>
                </Link>
              ) : null}
              <div className="homeMagazineList">
                {(posts.data || []).slice(1, 5).map((post) => (
                  <BlogCard key={post.id} post={post} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {(reviews.data || []).length ? (
          <section className="btSectionBox btVoiceSection homeVoiceV10">
            <TitleLine title="تجربه خریداران" href="/reviews" />
            <div className="btVoiceGrid voiceGridV10">
              {reviews.data.slice(0, 4).map((review) => (
                <article key={review.id} className="voiceCardV10">
                  <div className="voiceQuoteMark">“</div>
                  <header>
                    {review.product?.thumbnail_path ? (
                      <SmartImage
                        className="voiceProductImage"
                        src={review.product.thumbnail_path}
                        alt={review.product.name}
                      />
                    ) : (
                      <i>{review.author_name.slice(0, 1)}</i>
                    )}
                    <span>
                      <b>{review.author_name}</b>
                      <small>
                        {review.is_verified_purchase
                          ? "خریدار واقعی"
                          : "کاربر برتر دیجیتال"}
                      </small>
                    </span>
                    <div className="voiceStars">
                      {Array.from({ length: 5 }, (_, index) => (
                        <Icon
                          name="star"
                          key={index}
                          className={
                            index < Math.round(Number(review.rating || 0))
                              ? "on"
                              : ""
                          }
                        />
                      ))}
                    </div>
                  </header>
                  {review.title ? <h3>{review.title}</h3> : null}
                  <p>{review.body}</p>
                  {review.product ? (
                    <Link href={`/product/${review.product.slug}`}>
                      <span>{review.product.name}</span>
                      <Icon name="arrow" />
                    </Link>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <HomeBartarStory stats={experience?.data || null} />
      </div>
    </div>
  );
}
