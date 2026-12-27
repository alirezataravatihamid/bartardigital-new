"use client";

export function SkeletonPulse({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton-pulse ${className}`} style={style} aria-hidden="true" />;
}

export function SkeletonWave({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton-wave ${className}`} style={style} aria-hidden="true" />;
}

export function SkeletonShimmer({ className = "", style, children }: { className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  return <div className={`skeleton-shimmer ${className}`} style={style} aria-hidden="true">{children}</div>;
}

export function SkeletonText({ lines = 1, className = "", style }: { lines?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`skeleton-text ${className}`} style={style} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonWave key={i} className="skeleton-text-line" style={{ width: i === lines - 1 ? "70%" : "100%" }} />
      ))}
    </div>
  );
}

export function SkeletonAvatar({ size = 40, className = "", shape = "circle" }: { size?: number; className?: string; shape?: "circle" | "square" }) {
  return (
    <SkeletonWave
      className={`skeleton-avatar ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: shape === "circle" ? "50%" : "8px",
      }}
    />
  );
}

export function SkeletonImage({ aspectRatio = "1/1", className = "", style }: { aspectRatio?: string; className?: string; style?: React.CSSProperties }) {
  const [w, h] = aspectRatio.split("/").map(Number);
  return (
    <div className={`skeleton-image ${className}`} style={style} aria-hidden="true">
      <SkeletonWave
        style={{
          aspectRatio: `${w}/${h}`,
          borderRadius: "12px",
          background: "linear-gradient(90deg, #eef2f7 25%, #f5f8fc 50%, #eef2f7 75%)",
          backgroundSize: "200% 100%",
        }}
      />
    </div>
  );
}

export function SkeletonCard({ variant = "product", className = "" }: { variant?: "product" | "blog" | "category" | "brand"; className?: string }) {
  const baseClass = `skeleton-card skeleton-card--${variant} ${className}`;
  switch (variant) {
    case "product":
      return (
        <article className={baseClass} aria-hidden="true">
          <SkeletonImage aspectRatio="1/1" className="skeleton-card__image" />
          <div className="skeleton-card__body">
            <SkeletonText lines={1} className="skeleton-card__brand" />
            <SkeletonText lines={2} className="skeleton-card__title" />
            <SkeletonText lines={1} className="skeleton-card__meta" />
            <SkeletonText lines={1} className="skeleton-card__price" />
          </div>
        </article>
      );
    case "blog":
      return (
        <article className={baseClass} aria-hidden="true">
          <SkeletonImage aspectRatio="16/9" className="skeleton-card__image" />
          <div className="skeleton-card__body">
            <SkeletonText lines={1} className="skeleton-card__category" />
            <SkeletonText lines={2} className="skeleton-card__title" />
            <SkeletonText lines={1} className="skeleton-card__excerpt" />
            <SkeletonText lines={1} className="skeleton-card__meta" />
          </div>
        </article>
      );
    case "category":
      return (
        <a className={baseClass} aria-hidden="true">
          <SkeletonImage aspectRatio="1/1" className="skeleton-card__image" />
          <SkeletonText lines={1} className="skeleton-card__label" />
        </a>
      );
    case "brand":
      return (
        <a className={baseClass} aria-hidden="true">
          <SkeletonImage aspectRatio="3/1" className="skeleton-card__image" />
        </a>
      );
    default:
      return null;
  }
}

export function SkeletonHero({ className = "" }: { className?: string }) {
  return (
    <section className={`skeleton-hero ${className}`} aria-hidden="true">
      <SkeletonImage aspectRatio="16/9" className="skeleton-hero__image" />
      <div className="skeleton-hero__content">
        <SkeletonText lines={1} className="skeleton-hero__kicker" />
        <SkeletonText lines={2} className="skeleton-hero__title" />
        <SkeletonText lines={2} className="skeleton-hero__desc" />
        <SkeletonWave className="skeleton-hero__cta" style={{ width: 140, height: 40, borderRadius: "8px" }} />
      </div>
    </section>
  );
}

export function SkeletonCategoryGrid({ count = 8, className = "" }: { count?: number; className?: string }) {
  return (
    <div className={`skeleton-category-grid ${className}`} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} variant="category" />
      ))}
    </div>
  );
}

export function SkeletonProductRail({ count = 6, className = "" }: { count?: number; className?: string }) {
  return (
    <div className={`skeleton-product-rail ${className}`} aria-hidden="true">
      <div className="skeleton-product-rail__header">
        <SkeletonText lines={1} className="skeleton-product-rail__title" style={{ width: 180 }} />
      </div>
      <div className="skeleton-product-rail__list">
        {Array.from({ length: count }).map((_, i) => (
          <SkeletonCard key={i} variant="product" />
        ))}
      </div>
    </div>
  );
}

export function SkeletonBrandRail({ count = 8, className = "" }: { count?: number; className?: string }) {
  return (
    <div className={`skeleton-brand-rail ${className}`} aria-hidden="true">
      <SkeletonText lines={1} className="skeleton-brand-rail__title" style={{ width: 140 }} />
      <div className="skeleton-brand-rail__list">
        {Array.from({ length: count }).map((_, i) => (
          <SkeletonCard key={i} variant="brand" />
        ))}
      </div>
    </div>
  );
}

export function SkeletonTrustBar({ count = 4, className = "" }: { count?: number; className?: string }) {
  return (
    <div className={`skeleton-trust-bar ${className}`} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-trust-item">
          <SkeletonWave className="skeleton-trust-icon" style={{ width: 40, height: 40, borderRadius: "10px" }} />
          <SkeletonText lines={2} className="skeleton-trust-text" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonBannerPair({ className = "" }: { className?: string }) {
  return (
    <div className={`skeleton-banner-pair ${className}`} aria-hidden="true">
      <SkeletonImage aspectRatio="3.25/1" className="skeleton-banner" />
      <SkeletonImage aspectRatio="3.25/1" className="skeleton-banner" />
    </div>
  );
}

export function SkeletonMagazine({ className = "" }: { className?: string }) {
  return (
    <section className={`skeleton-magazine ${className}`} aria-hidden="true">
      <div className="skeleton-magazine__header">
        <SkeletonText lines={1} className="skeleton-magazine__title" style={{ width: 160 }} />
      </div>
      <div className="skeleton-magazine__lead">
        <SkeletonImage aspectRatio="16/9" className="skeleton-magazine__image" />
        <div className="skeleton-magazine__content">
          <SkeletonText lines={1} className="skeleton-magazine__category" />
          <SkeletonText lines={2} className="skeleton-magazine__title" />
          <SkeletonText lines={3} className="skeleton-magazine__excerpt" />
          <div className="skeleton-magazine__author">
            <SkeletonAvatar size={32} />
            <SkeletonText lines={2} className="skeleton-magazine__author-info" />
          </div>
        </div>
      </div>
      <div className="skeleton-magazine__list">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonCard key={i} variant="blog" />
        ))}
      </div>
    </section>
  );
}

export function SkeletonReviews({ count = 4, className = "" }: { count?: number; className?: string }) {
  return (
    <section className={`skeleton-reviews ${className}`} aria-hidden="true">
      <div className="skeleton-reviews__header">
        <SkeletonText lines={1} className="skeleton-reviews__title" style={{ width: 140 }} />
      </div>
      <div className="skeleton-reviews__grid">
        {Array.from({ length: count }).map((_, i) => (
          <article key={i} className="skeleton-review">
            <div className="skeleton-review__header">
              <SkeletonAvatar size={40} />
              <div>
                <SkeletonText lines={1} style={{ width: 100 }} />
                <SkeletonText lines={1} style={{ width: 80 }} />
              </div>
              <div className="skeleton-review__stars">
                {Array.from({ length: 5 }).map((_, j) => (
                  <SkeletonWave key={j} style={{ width: 16, height: 16, borderRadius: "2px" }} />
                ))}
              </div>
            </div>
            <SkeletonText lines={1} className="skeleton-review__title" />
            <SkeletonText lines={3} className="skeleton-review__body" />
          </article>
        ))}
      </div>
    </section>
  );
}

export function SkeletonPage({ variant = "home" }: { variant?: "home" | "catalog" | "product" | "blog" | "account" | "cart" }) {
  switch (variant) {
    case "home":
      return (
        <div className="skeleton-page skeleton-page--home" role="status" aria-label="در حال بارگذاری صفحه اصلی">
          <SkeletonHero className="skeleton-home-hero" />
          <div className="skeleton-home-promos" aria-hidden="true">
            {[0, 1].map((item) => (
              <div className="skeleton-home-promo" key={item}>
                <SkeletonWave className="skeleton-home-promo__icon" />
                <SkeletonText lines={2} className="skeleton-home-promo__text" />
              </div>
            ))}
          </div>
          <SkeletonProductRail count={4} className="skeleton-home-phones" />
          <SkeletonCategoryGrid count={8} className="skeleton-home-categories" />
          <section className="skeleton-home-special" aria-hidden="true">
            <header>
              <SkeletonWave className="skeleton-home-special__icon" />
              <SkeletonText lines={2} className="skeleton-home-special__title" />
              <SkeletonWave className="skeleton-home-special__action" />
            </header>
            <div className="skeleton-product-rail__list">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} variant="product" />)}
            </div>
          </section>
          <SkeletonBannerPair />
          <SkeletonProductRail count={4} />
          <SkeletonBannerPair />
          <SkeletonProductRail count={4} />
          <SkeletonProductRail count={4} />
          <SkeletonBannerPair />
          <SkeletonProductRail count={4} />
          <SkeletonProductRail count={4} />
          <SkeletonProductRail count={4} />
          <SkeletonProductRail count={4} />
          <SkeletonTrustBar count={4} />
          <SkeletonBrandRail count={6} />
          <SkeletonMagazine />
          <SkeletonReviews count={2} />
          <section className="skeleton-home-story" aria-hidden="true">
            <SkeletonText lines={2} className="skeleton-home-story__heading" />
            <div>{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} variant="brand" />)}</div>
          </section>
        </div>
      );
    case "catalog":
      return (
        <div className="skeleton-page skeleton-page--catalog" aria-label="در حال بارگذاری کاتالوگ">
          <div className="skeleton-catalog__header">
            <SkeletonImage aspectRatio="4/1" className="skeleton-catalog__hero" />
            <SkeletonText lines={2} className="skeleton-catalog__title" />
          </div>
          <div className="skeleton-catalog__layout">
            <aside className="skeleton-catalog__filters">
              <SkeletonText lines={1} style={{ width: 120 }} />
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton-filter-group">
                  <SkeletonText lines={1} style={{ width: 100 }} />
                  {Array.from({ length: 4 }).map((_, j) => (
                    <SkeletonWave key={j} style={{ width: "80%", height: 20, borderRadius: "4px", marginTop: 8 }} />
                  ))}
                </div>
              ))}
            </aside>
            <main className="skeleton-catalog__results">
              <div className="skeleton-catalog__sort">
                {Array.from({ length: 4 }).map((_, i) => (
                  <SkeletonWave key={i} style={{ width: 80, height: 32, borderRadius: "6px" }} />
                ))}
              </div>
              <div className="skeleton-catalog__grid">
                {Array.from({ length: 10 }).map((_, i) => (
                  <SkeletonCard key={i} variant="product" />
                ))}
              </div>
              <div className="skeleton-catalog__pagination">
                {Array.from({ length: 5 }).map((_, i) => (
                  <SkeletonWave key={i} style={{ width: 40, height: 40, borderRadius: "8px" }} />
                ))}
              </div>
            </main>
          </div>
        </div>
      );
    case "product":
      return (
        <div className="skeleton-page skeleton-page--product" aria-label="در حال بارگذاری صفحه محصول">
          <div className="skeleton-product__gallery">
            <SkeletonImage aspectRatio="1/1" className="skeleton-product__main-image" />
            <div className="skeleton-product__thumbs">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonImage key={i} aspectRatio="1/1" className="skeleton-product__thumb" />
              ))}
            </div>
          </div>
          <div className="skeleton-product__info">
            <SkeletonText lines={1} className="skeleton-product__brand" />
            <SkeletonText lines={2} className="skeleton-product__title" />
            <SkeletonText lines={1} className="skeleton-product__rating" />
            <SkeletonText lines={2} className="skeleton-product__price" />
            <SkeletonWave className="skeleton-product__actions" style={{ height: 48, borderRadius: "10px" }} />
            <div className="skeleton-product__services">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton-service">
                  <SkeletonWave style={{ width: 40, height: 40, borderRadius: "8px" }} />
                  <SkeletonText lines={2} />
                </div>
              ))}
            </div>
          </div>
          <div className="skeleton-product__details">
            <SkeletonText lines={1} style={{ width: 140, marginBottom: 16 }} />
            <SkeletonText lines={6} />
            <SkeletonText lines={1} style={{ width: 140, marginTop: 24, marginBottom: 16 }} />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton-spec-row">
                <SkeletonText lines={1} style={{ width: 120 }} />
                <SkeletonText lines={1} style={{ width: 200 }} />
              </div>
            ))}
          </div>
        </div>
      );
    case "blog":
      return (
        <div className="skeleton-page skeleton-page--blog" aria-label="در حال بارگذاری مجله">
          <SkeletonImage aspectRatio="16/9" className="skeleton-blog__hero" />
          <div className="skeleton-blog__content">
            <SkeletonText lines={1} className="skeleton-blog__category" />
            <SkeletonText lines={2} className="skeleton-blog__title" />
            <SkeletonText lines={2} className="skeleton-blog__meta" />
            <SkeletonAvatar size={40} className="skeleton-blog__author-avatar" />
            <SkeletonText lines={2} className="skeleton-blog__author" />
            <div className="skeleton-blog__body">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonText key={i} lines={1} />
              ))}
            </div>
          </div>
          <div className="skeleton-blog__related">
            <SkeletonText lines={1} style={{ width: 160, marginBottom: 16 }} />
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} variant="blog" />
            ))}
          </div>
        </div>
      );
    case "account":
      return (
        <div className="skeleton-page skeleton-page--account" aria-label="در حال بارگذاری حساب کاربری">
          <div className="skeleton-account__sidebar">
            <SkeletonAvatar size={80} />
            <SkeletonText lines={1} style={{ width: 160, marginTop: 12, textAlign: "center" }} />
            <SkeletonText lines={1} style={{ width: 120, marginTop: 4, textAlign: "center" }} />
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="skeleton-account__nav-item">
                <SkeletonWave style={{ width: 20, height: 20, borderRadius: "4px" }} />
                <SkeletonText lines={1} style={{ width: 100 }} />
              </div>
            ))}
          </div>
          <div className="skeleton-account__main">
            <SkeletonImage aspectRatio="4/1" className="skeleton-account__hero" />
            <div className="skeleton-account__stats">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-stat">
                  <SkeletonText lines={1} style={{ width: 80 }} />
                  <SkeletonText lines={1} style={{ width: 60 }} />
                </div>
              ))}
            </div>
            <div className="skeleton-account__panel">
              <SkeletonText lines={1} style={{ width: 160, marginBottom: 16 }} />
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-account__row">
                  <SkeletonText lines={1} style={{ width: 120 }} />
                  <SkeletonWave style={{ flex: 1, height: 20, borderRadius: "4px" }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    case "cart":
      return (
        <div className="skeleton-page skeleton-page--cart" aria-label="در حال بارگذاری سبد خرید">
          <main className="skeleton-cart__items">
            {Array.from({ length: 3 }).map((_, i) => (
              <article key={i} className="skeleton-cart-item">
                <SkeletonImage aspectRatio="1/1" className="skeleton-cart-item__image" style={{ width: 80, height: 80 }} />
                <div className="skeleton-cart-item__details">
                  <SkeletonText lines={2} className="skeleton-cart-item__title" />
                  <SkeletonText lines={1} className="skeleton-cart-item__meta" />
                  <SkeletonText lines={1} className="skeleton-cart-item__price" />
                </div>
                <div className="skeleton-cart-item__actions">
                  <SkeletonWave style={{ width: 100, height: 36, borderRadius: "8px" }} />
                </div>
              </article>
            ))}
          </main>
          <aside className="skeleton-cart__summary">
            <SkeletonText lines={1} style={{ width: 120, marginBottom: 16 }} />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton-cart__row">
                <SkeletonText lines={1} style={{ width: 100 }} />
                <SkeletonText lines={1} style={{ width: 80 }} />
              </div>
            ))}
            <SkeletonWave className="skeleton-cart__checkout" style={{ height: 52, borderRadius: "10px", marginTop: 16 }} />
          </aside>
        </div>
      );
    default:
      return (
        <div className="skeleton-page" aria-label="در حال بارگذاری">
          <SkeletonText lines={1} style={{ width: 200 }} />
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} variant="product" />
          ))}
        </div>
      );
  }
}