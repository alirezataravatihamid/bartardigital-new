"use client";

import Link from "next/link";
import {
  useStoredValue,
  writeStoredValue,
  parseStoredIds,
} from "@/lib/storage";

const KEY = "bd_compare_products";
export function CompareDock() {
  const ids = parseStoredIds(useStoredValue(KEY));
  if (!ids.length) return null;
  return (
    <div className="compareDock">
      <span>
        <b>{ids.length.toLocaleString("fa-IR")}</b> کالا برای مقایسه
      </span>
      <Link href={`/compare/${encodeURIComponent(ids.join(","))}`}>
        مقایسه کن
      </Link>
      <button
        type="button"
        onClick={() => {
          writeStoredValue(KEY, "");
          window.dispatchEvent(new CustomEvent("bd-compare-change"));
        }}
        aria-label="پاک کردن فهرست مقایسه"
      >
        پاک کردن
      </button>
    </div>
  );
}
