"use client";

import {
  useStoredValue,
  readStoredValue,
  writeStoredValue,
  parseStoredIds,
} from "@/lib/storage";
import { Icon } from "./Icon";

const KEY = "bd_compare_products";

export function CompareButton({ productId }: { productId: string }) {
  const saved = useStoredValue(KEY);
  const active = parseStoredIds(saved).includes(productId);

  function toggle() {
    let ids = parseStoredIds(readStoredValue(KEY));
    if (ids.includes(productId)) ids = ids.filter((id) => id !== productId);
    else if (ids.length < 4) ids = [...ids, productId];
    else {
      alert("حداکثر چهار محصول قابل مقایسه است.");
      return;
    }
    writeStoredValue(KEY, JSON.stringify(ids));
    dispatchEvent(new CustomEvent("bd-compare-change"));
  }

  const label = active ? "حذف از مقایسه" : "افزودن به مقایسه";
  return (
    <button
      type="button"
      className={`iconAction compareIconOnly ${active ? "active" : ""}`}
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-pressed={active}
    >
      <Icon name="compare" />
    </button>
  );
}
