"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { toman } from "@/lib/format";
import type { Product, ProductOffer } from "@/types/api";
import { SmartImage } from "@/components/SmartImage";

type BundleCampaign = {
  id: string;
  name: string;
  label: string;
  code?: string | null;
  application_mode: "code" | "automatic";
  type: "percent" | "fixed" | "fixed_total";
  amount: number;
  maximum_discount?: number | null;
  required_product_ids: string[];
  discount_product_ids: string[];
  required_product_quantities: Record<string, number>;
  products: Product[];
};

function liveOffer(product: Product): ProductOffer | null {
  const offers = (product.variants || []).flatMap((variant) => variant.offers || []).filter((offer) => offer.is_active !== false && (offer.stock || 0) > 0).sort((a, b) => a.price - b.price);
  return offers[0] || product.best_offer || null;
}

function rewardText(campaign: BundleCampaign): string {
  if (campaign.type === "percent") return `${campaign.amount.toLocaleString("fa-IR")}٪ تخفیف خرید ترکیبی`;
  if (campaign.type === "fixed_total") return `مجموع این بسته ${toman(campaign.amount)}`;
  return `${toman(campaign.amount)} تخفیف خرید ترکیبی`;
}

export function BundlePromotions({ campaigns }: { campaigns: BundleCampaign[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<Record<string, string>>({});

  async function addBundle(campaign: BundleCampaign) {
    setBusy(campaign.id);
    setMessage((current) => ({ ...current, [campaign.id]: "" }));
    try {
      const cart = await api.cart();
      const existing = new Set((cart.data?.items || []).map((item) => item.product?.id).filter(Boolean));
      for (const product of campaign.products) {
        if (existing.has(product.id)) continue;
        const offer = liveOffer(product);
        if (!offer?.id || (offer.stock || 0) <= 0) throw new Error(`«${product.name}» در حال حاضر موجود نیست.`);
        const quantity = Math.max(1, Number(campaign.required_product_quantities?.[product.id] || 1));
        await api.addToCart(offer.id, quantity);
        existing.add(product.id);
      }
      const suffix = campaign.application_mode === "code" && campaign.code ? ` کد ${campaign.code} را در پرداخت اعمال کنید.` : " تخفیف به‌صورت خودکار در پرداخت محاسبه می‌شود.";
      setMessage((current) => ({ ...current, [campaign.id]: `کالاهای لازم به سبد اضافه شدند.${suffix}` }));
      window.dispatchEvent(new CustomEvent("bd:cart-updated"));
    } catch (error) {
      setMessage((current) => ({ ...current, [campaign.id]: error instanceof Error ? error.message : "افزودن بسته انجام نشد." }));
    } finally {
      setBusy(null);
    }
  }

  if (!campaigns.length) return null;
  return <section className="bundlePromotions" aria-label="پیشنهاد خرید ترکیبی">
    <header className="bundlePromotionsHead"><div><span className="bundleSpark">٪</span><div><h2>با هم بخرید، کمتر پرداخت کنید</h2><p>پیشنهادهای هوشمند برای خرید کالاهای مکمل با قیمت بهتر</p></div></div><span>پیشنهاد ویژه</span></header>
    <div className="bundlePromotionRail">
      {campaigns.map((campaign) => {
        const total = campaign.products.reduce((sum, product) => sum + Number(liveOffer(product)?.price || 0) * Math.max(1, Number(campaign.required_product_quantities?.[product.id] || 1)), 0);
        return <article className="bundlePromotionCard" key={campaign.id}>
          <div className="bundleProductRow">
            {campaign.products.map((product, index) => <div className="bundleProductUnit" key={product.id}>
              {index ? <span className="bundlePlus">+</span> : null}
              <Link href={`/product/${product.slug}`} className="bundleProductLink">
                <span className="bundleProductImage"><SmartImage src={product.thumbnail_path} alt={product.name}/></span>
                <span><b>{product.name}</b><small>{liveOffer(product) ? toman(liveOffer(product)!.price) : "ناموجود"}</small></span>
              </Link>
            </div>)}
          </div>
          <div className="bundleReward">
            <div><strong>{campaign.label}</strong><span>{rewardText(campaign)}</span>{campaign.code ? <small>کد تخفیف: <b>{campaign.code}</b></small> : <small>اعمال خودکار در سبد خرید</small>}</div>
            <div className="bundleTotal"><small>جمع قیمت کالاها</small><b>{toman(total)}</b></div>
          </div>
          <div className="bundleActions"><button type="button" disabled={busy === campaign.id} onClick={() => addBundle(campaign)}>{busy === campaign.id ? "در حال افزودن…" : "افزودن این ترکیب به سبد"}</button><Link href="/checkout">مشاهده سبد</Link></div>
          {message[campaign.id] ? <p className="bundleMessage">{message[campaign.id]}</p> : null}
        </article>;
      })}
    </div>
  </section>;
}
