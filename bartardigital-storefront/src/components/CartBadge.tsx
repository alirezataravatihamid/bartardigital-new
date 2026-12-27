"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export function CartBadge() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const sync = () => api.cart().then((payload) => setCount(payload.data.items_count)).catch(() => setCount(0));
    const heartbeat = (event: Event) => {
      const detail = (event as CustomEvent<{ items_count?: number }>).detail;
      if (typeof detail?.items_count === "number") setCount(detail.items_count);
    };
    sync();
    window.addEventListener("bd-cart-changed", sync);
    window.addEventListener("bd-cart-heartbeat", heartbeat as EventListener);
    return () => { window.removeEventListener("bd-cart-changed", sync); window.removeEventListener("bd-cart-heartbeat", heartbeat as EventListener); };
  }, []);
  return <i>{count.toLocaleString("fa-IR")}</i>;
}
