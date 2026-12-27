"use client";

import Link from "next/link";
import { useState } from "react";
import { SmartImage } from "./SmartImage";
import { Icon } from "./Icon";
import { buildCatalogPath } from "@/lib/catalog-route";

const banner = "/theme/img/banners/home-banners";
const campaigns = [
  { image: "iphone-banner2.webp", label: "گوشی‌های اپل", href: buildCatalogPath({ brand: "apple" }) },
  { image: "redminote15series.webp", label: "سری ردمی نوت ۱۵", href: buildCatalogPath({ q: "Redmi Note 15" }) },
  { image: "a57.webp", label: "سامسونگ گلکسی A57", href: buildCatalogPath({ q: "Galaxy A57" }) },
];

export function StoreHero() {
  const [index, setIndex] = useState(0);
  const selected = campaigns[index];

  return (
    <section className="bartarCampaign" aria-label="کمپین‌های برتر دیجیتال">
      <div className="bartarCampaignMain">
        <Link href={selected.href} className="bartarCampaignImage">
          <SmartImage src={`${banner}/${selected.image}`} alt={selected.label} eager={index === 0} />
        </Link>
        <div className="bartarCampaignTabs" aria-label="انتخاب کمپین">
          {campaigns.map((campaign, position) => (
            <button
              key={campaign.image}
              type="button"
              aria-pressed={index === position}
              onClick={() => setIndex(position)}
            >
              {campaign.label}
            </button>
          ))}
        </div>
      </div>
      <div className="bartarCampaignLinks">
        <Link href="/special"><Icon name="flash" /><span>پیشنهادهای ویژه</span><Icon name="arrowLeft" /></Link>
        <Link href="/used"><Icon name="refresh" /><span>خرید کالای کارکرده</span><Icon name="arrowLeft" /></Link>
        <Link href="/compare"><Icon name="compare" /><span>مقایسه کالاها</span><Icon name="arrowLeft" /></Link>
      </div>
    </section>
  );
}
