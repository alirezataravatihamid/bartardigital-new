"use client";

import type { PriceHistoryPoint } from "@/types/api";
import { toman } from "@/lib/format";

export function PriceHistoryChart({ points }: { points: PriceHistoryPoint[] }) {
  if (!points.length) return <div className="chartEmpty">با تغییر قیمت، نمودار شش‌ماهه در این بخش ساخته می‌شود.</div>;
  const prices = points.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = Math.max(1, max - min);
  const coords = points.map((point, index) => {
    const x = points.length === 1 ? 50 : (index / (points.length - 1)) * 100;
    const y = 92 - ((point.price - min) / range) * 78;
    return `${x},${y}`;
  }).join(" ");
  const latest = points[points.length - 1];
  return <div className="priceHistoryChart">
    <div className="chartStats"><span><small>کمترین</small><b>{toman(min)}</b></span><span><small>بیشترین</small><b>{toman(max)}</b></span><span><small>قیمت فعلی</small><b>{toman(latest.price)}</b></span></div>
    <svg className="priceHistorySvg" width="100%" height="220" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="نمودار تغییرات قیمت"><defs><linearGradient id="priceArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--primary)" stopOpacity=".25"/><stop offset="1" stopColor="var(--primary)" stopOpacity="0"/></linearGradient></defs><polyline points={`0,100 ${coords} 100,100`} fill="url(#priceArea)" stroke="none"/><polyline points={coords} fill="none" stroke="var(--primary)" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>
    <div className="chartDates"><span>{new Date(points[0].captured_at).toLocaleDateString("fa-IR")}</span><span>{new Date(latest.captured_at).toLocaleDateString("fa-IR")}</span></div>
  </div>;
}
