"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function CatalogRetryButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="primary"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? "در حال دریافت…" : "تلاش دوباره"}
    </button>
  );
}
