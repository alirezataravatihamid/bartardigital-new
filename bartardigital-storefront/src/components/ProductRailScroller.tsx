"use client";

import { useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

export function ProductRailScroller({
  children,
  label,
  className = "",
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  function move(next: boolean) {
    const element = ref.current;
    if (!element) return;
    const cards = Array.from(element.children) as HTMLElement[];
    const bounds = element.getBoundingClientRect();
    const visible = cards
      .map((card, index) => ({ card, index, rect: card.getBoundingClientRect() }))
      .filter(({ rect }) => rect.right > bounds.left + 1 && rect.left < bounds.right - 1);
    if (!visible.length) return;

    const targetIndex = next
      ? visible[visible.length - 1].index + 1
      : visible[0].index - 1;
    const target = cards[targetIndex];
    if (!target) return;
    target.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }
  return (
    <div className={`storeRailFrame ${className}`.trim()}>
      <div className="btProductRail" ref={ref} tabIndex={0} aria-label={label}>
        {children}
      </div>
      <div className="storeRailButtons">
        <button
          className="storeRailPrevious"
          type="button"
          onClick={() => move(false)}
          aria-label={`محصولات قبلی ${label}`}
        >
          <Icon name="arrowRight" />
        </button>
        <button
          className="storeRailNext"
          type="button"
          onClick={() => move(true)}
          aria-label={`محصولات بعدی ${label}`}
        >
          <Icon name="arrowLeft" />
        </button>
      </div>
    </div>
  );
}
