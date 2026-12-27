"use client";
import { useEffect, useMemo, useState } from "react";
import type { Product, ProductOffer, ProductVariant } from "@/types/api";
import { toman } from "@/lib/format";
import { AddToCartButton } from "@/components/AddToCartButton";
import { PriceAlertForm } from "@/components/PriceAlertForm";
import { SaleCountdown } from "@/components/SaleCountdown";
import { Icon } from "@/components/Icon";
import { SmartImage } from "@/components/SmartImage";

function discount(offer?: ProductOffer) {
  return !offer?.compare_at_price || offer.compare_at_price <= offer.price
    ? 0
    : Math.round((1 - offer.price / offer.compare_at_price) * 100);
}
function hasStock(v: ProductVariant) {
  return v.offers?.some((o) => o.is_active !== false && (o.stock || 0) > 0);
}
function warrantyPrice(
  w: NonNullable<Product["warranties"]>[number],
  base: number,
) {
  if (w.pricing_type === "percent") {
    const p = Math.round(base * ((w.amount || 0) / 100));
    return w.max_amount ? Math.min(p, w.max_amount) : p;
  }
  return w.amount || w.price || 0;
}
const fa = (value: number | undefined, digits = 1) =>
  Number(value || 0).toLocaleString("fa-IR", { maximumFractionDigits: digits });

function authenticityText(value?: string) {
  if (value === "used") return "کالای کارکرده کارشناسی‌شده";
  if (value === "refurbished") return "کالای بازسازی‌شده با اعلام وضعیت";
  if (value === "non_original") return "کالای غیراصل با اطلاع خریدار";
  if (value === "unknown") return "وضعیت اصالت در توضیحات فروشنده";
  return "اصالت کالا تضمین می‌شود";
}

function SellerIdentity({
  offer,
  compact = false,
}: {
  offer?: ProductOffer;
  compact?: boolean;
}) {
  const seller = offer?.seller;
  return (
    <div className={`marketSellerIdentity ${compact ? "compact" : ""}`}>
      <span className="marketSellerLogo">
        <SmartImage src={seller?.logo_path} alt={seller?.name || "فروشنده"} />
      </span>
      <span className="marketSellerText">
        <b>{seller?.name || "برتر دیجیتال"}</b>
        <small>{seller?.performance_badge || "فروشنده این کالا"}</small>
      </span>
    </div>
  );
}

export function ProductPurchase({ product }: { product: Product }) {
  const variants = useMemo(() => product.variants || [], [product.variants]);
  const first = variants.find(hasStock) || variants[0];
  const attributeNames = useMemo(
    () =>
      Array.from(
        new Set(variants.flatMap((v) => Object.keys(v.attributes || {}))),
      ),
    [variants],
  );
  const attributeValues = useMemo<Record<string, string[]>>(
    () =>
      Object.fromEntries(
        attributeNames.map((name) => [
          name,
          Array.from(
            new Set(
              variants
                .map((v) => v.attributes?.[name])
                .filter(Boolean) as string[],
            ),
          ),
        ]),
      ),
    [attributeNames, variants],
  );
  const [explicitVariantId, setExplicitVariantId] = useState(first?.id || "");
  const [selection, setSelection] = useState<Record<string, string>>(
    () => first?.attributes || {},
  );
  const variant = useMemo(
    () =>
      attributeNames.length
        ? variants.find((v) =>
            attributeNames.every(
              (name) =>
                !selection[name] || v.attributes?.[name] === selection[name],
            ),
          ) || first
        : variants.find((v) => v.id === explicitVariantId) || first,
    [variants, attributeNames, selection, first, explicitVariantId],
  );
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("bd:variant-image", {
        detail: variant?.image_path || product.thumbnail_path || "",
      }),
    );
  }, [variant?.image_path, product.thumbnail_path]);
  const offers = useMemo(
    () =>
      (variant?.offers || [])
        .filter((o) => o.is_active !== false)
        .slice()
        .sort((a, b) => {
          if (!(a.stock || 0) && (b.stock || 0)) return 1;
          if (!(b.stock || 0) && (a.stock || 0)) return -1;
          return a.price - b.price;
        }),
    [variant],
  );
  const [offerSelection, setOfferSelection] = useState({
    variantId: variant?.id,
    offerId: offers[0]?.id,
  });
  const selectedOffer =
    offerSelection.variantId === variant?.id
      ? offers.find((o) => o.id === offerSelection.offerId) || offers[0]
      : offers[0];
  const defaultWarranty =
    product.warranties?.find((w) => w.is_default) || product.warranties?.[0];
  const [warrantyId, setWarrantyId] = useState(defaultWarranty?.id || "");
  const selectedWarranty = product.warranties?.find((w) => w.id === warrantyId);
  const warrantyCost =
    selectedOffer && selectedWarranty
      ? warrantyPrice(selectedWarranty, selectedOffer.price)
      : 0;
  const finalPrice = (selectedOffer?.price || 0) + warrantyCost;
  const optionAvailable = (name: string, value: string) =>
    variants.some((v) => hasStock(v) && v.attributes?.[name] === value);
  const chooseAttribute = (name: string, value: string) => {
    const candidates = variants.filter(
      (v) => hasStock(v) && v.attributes?.[name] === value,
    );
    const next =
      candidates.find((v) =>
        attributeNames.every(
          (other) =>
            other === name ||
            !selection[other] ||
            v.attributes?.[other] === selection[other],
        ),
      ) || candidates[0];
    if (next) setSelection(next.attributes || {});
  };
  const seller = selectedOffer?.seller;
  return (
    <div className="purchaseStack">
      {product.sale_countdown_enabled && product.sale_ends_at ? (
        <SaleCountdown endsAt={product.sale_ends_at} />
      ) : null}
      {attributeNames.map((name) => attributeValues[name].length === 1 ? (
        <div className="marketFixedAttribute" key={name}><span>{name}</span><b>{attributeValues[name][0]}</b></div>
      ) : (
        <div className="attributeSelector" key={name}>
          <div className="pickerTitle">
            <b>انتخاب {name}</b>
            <small>{selection[name] || "انتخاب نشده"}</small>
          </div>
          <div>
            {attributeValues[name].map((value) => (
              <button
                type="button"
                key={value}
                disabled={!optionAvailable(name, value)}
                className={selection[name] === value ? "active" : ""}
                onClick={() => chooseAttribute(name, value)}
              >
                {name.toLowerCase().includes("رنگ") ? (
                  <i className="colorDot" />
                ) : null}
                <span>{value}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {attributeNames.length === 0 && variants.length > 1 ? (
        <div className="variantPicker proVariantPicker">
          <div className="pickerTitle">
            <b>انتخاب مدل</b>
            <small>{variant?.name}</small>
          </div>
          <div>
            {variants.map((item) => (
              <button
                type="button"
                key={item.id}
                className={item.id === variant?.id ? "active" : ""}
                onClick={() => setExplicitVariantId(item.id)}
                disabled={!hasStock(item)}
              >
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {product.warranties?.length ? (
        <div className="marketWarranty">
          <label>
            <span><Icon name="shield" /> گارانتی افزوده</span>
            <select value={warrantyId} onChange={(event) => setWarrantyId(event.target.value)}>
              <option value="">بدون گارانتی افزوده</option>
              {product.warranties.map((warranty) => {
                const price = selectedOffer ? warrantyPrice(warranty, selectedOffer.price) : warranty.price;
                return <option value={warranty.id} key={warranty.id}>
                  {warranty.name}{price ? ` · + ${toman(price)}` : ""}
                </option>;
              })}
            </select>
          </label>
          {selectedWarranty ? (
            <small>
              {[selectedWarranty.provider_name, selectedWarranty.duration_months
                ? `${selectedWarranty.duration_months.toLocaleString("fa-IR")} ماه پوشش`
                : null].filter(Boolean).join(" · ")}
            </small>
          ) : null}
        </div>
      ) : null}
      <div className="buyBox marketplaceBuyBox">
        <div className="selectedSellerHead">
          <div>
            <small>فروشنده منتخب</small>
            <SellerIdentity offer={selectedOffer} />
          </div>
          {selectedOffer?.is_best_price ||
          selectedOffer?.id === offers[0]?.id ? (
            <span className="bestSellerPrice">کمترین قیمت</span>
          ) : null}
        </div>
        <div className="sellerTrustStrip">
          <span>
            <b>
              {seller?.rating_count ? `${fa(seller.satisfaction_rate)}٪` : "—"}
            </b>
            <small>رضایت خریداران</small>
          </span>
          <span>
            <b>
              <Icon name="star" />{" "}
              {seller?.rating_count ? fa(seller.rating_average) : "—"}
            </b>
            <small>{fa(seller?.rating_count, 0)} امتیاز</small>
          </span>
          <span>
            <b>
              {seller?.successful_orders
                ? `${fa(seller.on_time_delivery_rate)}٪`
                : "—"}
            </b>
            <small>ارسال به‌موقع</small>
          </span>
        </div>
        <div className="buyBenefit">
          <span>
            <Icon name="shield" />
          </span>
          <div>
            <b>
              {selectedWarranty?.name ||
                selectedOffer?.warranty ||
                "تضمین اصالت و سلامت فیزیکی"}
            </b>
            <small>{authenticityText(product.authenticity)}</small>
          </div>
        </div>
        <div className="buyBenefit">
          <span>
            <Icon name="calendar" />
          </span>
          <div>
            <b>
              {selectedOffer?.stock
                ? `${selectedOffer.stock.toLocaleString("fa-IR")} عدد آماده فروش`
                : "فعلا ناموجود"}
            </b>
            <small>
              {selectedOffer?.lead_time_days
                ? `آماده‌سازی فروشنده حدود ${selectedOffer.lead_time_days.toLocaleString("fa-IR")} روز`
                : `زمان تحویل دقیق بر اساس شهر در پرداخت مشخص می‌شود`}
            </small>
          </div>
        </div>
        <div className="buyPrice">
          {selectedOffer?.compare_at_price &&
          selectedOffer.compare_at_price > selectedOffer.price ? (
            <div className="buyDiscount">
              <b>{discount(selectedOffer).toLocaleString("fa-IR")}٪</b>
              <del>{toman(selectedOffer.compare_at_price)}</del>
            </div>
          ) : null}
          <div>
            <strong>{selectedOffer ? toman(finalPrice) : "ناموجود"}</strong>
            {warrantyCost ? (
              <small>شامل {toman(warrantyCost)} گارانتی</small>
            ) : null}
          </div>
        </div>
        {selectedOffer ? (
          <AddToCartButton
            offerId={selectedOffer.id}
            warrantyId={warrantyId || null}
            disabled={!selectedOffer.stock}
          />
        ) : (
          <button className="disabledBuy" disabled>
            ناموجود
          </button>
        )}
        <PriceAlertForm productId={product.id} />
      </div>
      {offers.length > 1 ? (
        <details className="sellerOffers marketplaceSellerOffers sellerOffersDisclosure">
          <summary>
            <span>
              <b>فروشندگان دیگر این کالا</b>
              <small>
                {offers.length.toLocaleString("fa-IR")} پیشنهاد · مقایسه قیمت و
                کیفیت فروشنده
              </small>
            </span>
            <strong>
              مشاهده فروشندگان <Icon name="chevron" />
            </strong>
          </summary>
          <div className="sellerOffersListV10">
            {offers.map((offer, index) => (
              <button
                key={offer.id}
                type="button"
                className={offer.id === selectedOffer?.id ? "active" : ""}
                onClick={() =>
                  setOfferSelection({
                    variantId: variant?.id,
                    offerId: offer.id,
                  })
                }
              >
                <span className="sellerOfferMain">
                  <SellerIdentity offer={offer} compact />
                  <span className="sellerOfferTrust">
                    <em>{fa(offer.seller?.satisfaction_rate)}٪ رضایت</em>
                    <em>
                      <Icon name="star" /> {fa(offer.seller?.rating_average)}
                    </em>
                    {offer.seller?.on_time_delivery_rate ? (
                      <em>
                        {fa(offer.seller.on_time_delivery_rate)}٪ ارسال به‌موقع
                      </em>
                    ) : null}
                  </span>
                </span>
                <span className="sellerOfferDelivery">
                  <b>{offer.stock ? "موجود" : "ناموجود"}</b>
                  <small>
                    {offer.lead_time_days
                      ? `${offer.lead_time_days.toLocaleString("fa-IR")} روز آماده‌سازی`
                      : "آماده ارسال"}
                  </small>
                </span>
                <span className="sellerOfferPrice">
                  {index === 0 ? <em>کمترین قیمت</em> : null}
                  <strong>{toman(offer.price)}</strong>
                  {offer.compare_at_price &&
                  offer.compare_at_price > offer.price ? (
                    <del>{toman(offer.compare_at_price)}</del>
                  ) : null}
                </span>
                <span className="sellerOfferChoose">
                  {offer.id === selectedOffer?.id ? "انتخاب شده" : "انتخاب"}
                </span>
              </button>
            ))}
          </div>
        </details>
      ) : null}
      <div className="storeMobileBuyDock">
        <div>
          <small>{warrantyCost ? "مبلغ با گارانتی" : "قیمت کالا"}</small>
          <strong>{selectedOffer ? toman(finalPrice) : "ناموجود"}</strong>
        </div>
        {selectedOffer ? (
          <AddToCartButton
            offerId={selectedOffer.id}
            warrantyId={warrantyId || null}
            disabled={!selectedOffer.stock}
          />
        ) : (
          <button type="button" disabled className="disabledBuy">
            ناموجود
          </button>
        )}
      </div>
    </div>
  );
}
