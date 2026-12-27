import Link from "next/link";
import { CompareButton } from "./CompareButton";
import { Icon } from "./Icon";
import { SmartImage } from "./SmartImage";
import { WishlistButton } from "./WishlistButton";
import { toman } from "@/lib/format";
import type { Product } from "@/types/api";

export function ProductCard({
  product,
  variant = "default",
}: {
  product: Product;
  variant?: "default" | "home";
}) {
  const offers = (product.variants?.flatMap((variant) => variant.offers || []) || [])
    .filter((item) => item.is_active !== false);
  const bestAvailableOffer = offers
    .filter((item) => (item.stock || 0) > 0)
    .sort((first, second) => first.price - second.price)[0];
  const offer = product.best_offer || bestAvailableOffer || offers[0];
  const stock = product.stock ?? offer?.stock ?? 0;
  const compareAtPrice = product.compare_at_price ?? offer?.compare_at_price;
  const price = product.price ?? offer?.price;
  const hasDiscount = Boolean(compareAtPrice && price && compareAtPrice > price);
  const discountPercent = hasDiscount
    ? Math.round((1 - Number(price) / Number(compareAtPrice)) * 100)
    : 0;
  const rating = Math.max(0, Math.min(5, Number(product.rating_average || 0)));
  const isAvailable = stock > 0 && price != null;
  const isHomeCard = variant === "home";

  return (
    <article className={`productCard btProductCard${hasDiscount ? " hasDiscount" : ""}${isHomeCard ? " btHomeProductCard" : ""}`}>
      <div className="btProductImage btReferenceCardImage btProductVisual">
        <Link href={`/product/${encodeURIComponent(product.slug)}`} prefetch={false} aria-label={`مشاهده ${product.name}`}>
          <SmartImage src={product.thumbnail_path} alt={product.name} thumbnail />
        </Link>

        {!isHomeCard ? (
          <div className="btCardBadges">
            {product.badge_text ? <em>{product.badge_text}</em> : product.is_featured ? <em>پیشنهاد ویژه</em> : null}
            {!isAvailable ? <span>ناموجود</span> : null}
          </div>
        ) : null}

        {hasDiscount ? (
          <span className="btDiscountBadge">
            <b>{discountPercent.toLocaleString("fa-IR")}٪</b>
            
          </span>
        ) : null}

        {!isHomeCard ? (
          <div className="btCardActions">
            <WishlistButton productId={product.id} />
            <CompareButton productId={product.id} />
          </div>
        ) : null}

      </div>

      <Link className="btProductBody btReferenceCardBody" href={`/product/${encodeURIComponent(product.slug)}`} prefetch={false}>
        <div className="btCardIdentity">
          <div className="btProductMeta btReferenceCardMeta">
            <span>{product.brand?.name || "برتر دیجیتال"}</span>
            {!isHomeCard ? <small className={isAvailable ? undefined : "off"}>{isAvailable ? "موجود" : "ناموجود"}</small> : null}
          </div>
          <h3 className="btReferenceCardTitle">{product.name}</h3>
          {rating > 0 || product.reviews_count ? (
            <div className="btProductRating">
              <Icon name="star" />
              <b>{rating.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}</b>
              {!isHomeCard ? <small>{(product.reviews_count || 0).toLocaleString("fa-IR")} دیدگاه</small> : null}
            </div>
          ) : <div className="btProductRating isEmpty" aria-hidden="true" />}
        </div>

        <div className="btProductPrice btReferenceCardPrice">
          {hasDiscount ? (
            <div>
              
              <del>{toman(Number(compareAtPrice))}</del>
            </div>
          ) : null}

          <strong>{isAvailable ? toman(Number(price)) : "ناموجود"}</strong>
        </div>
      </Link>
    </article>
  );
}
