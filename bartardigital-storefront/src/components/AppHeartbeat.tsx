"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";

const VERSION_KEY = "bd_latest_app_version";
const INTERVAL_MS = 300_000;

async function clearClientCaches() {
  if ("caches" in window) {
    const names = await window.caches.keys();
    await Promise.all(names.map((name) => window.caches.delete(name)));
  }
  if ("serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker.getRegistration();
    try { await registration?.update(); } catch { /* non-fatal */ }
    registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
  }
}

export function AppHeartbeat() {
  useEffect(() => {
    let stopped = false;
    let busy = false;

    const run = async () => {
      if (stopped || busy) return;
      busy = true;
      try {
        const response = await api.heartbeat();
        if (stopped) return;
        const { auth, cart, version } = response.data;

        if (auth.has_token && auth.token_valid === false) {
          window.localStorage.removeItem("bd_customer_token");
          window.dispatchEvent(new CustomEvent("bd-customer-auth", { detail: { authenticated: false, reason: "expired" } }));
        } else if (auth.authenticated) {
          window.dispatchEvent(new CustomEvent("bd-customer-auth", { detail: { authenticated: true, user: auth.user } }));
        }

        if (cart.token) window.localStorage.setItem("bd_cart_token", cart.token);
        window.dispatchEvent(new CustomEvent("bd-cart-heartbeat", { detail: { items_count: cart.items_count } }));

        const latest = version.latest_version || version.current;
        const previous = window.localStorage.getItem(VERSION_KEY);
        const firstRunNeedsRefresh = !previous && version.update_available && latest !== version.current;
        if (!previous) window.localStorage.setItem(VERSION_KEY, latest);
        if (firstRunNeedsRefresh || (latest && previous !== null && previous !== latest)) {
          window.localStorage.setItem(VERSION_KEY, latest);
          await clearClientCaches();
          window.location.reload();
          return;
        }
      } catch {
        // Heartbeat must never interrupt normal browsing when the API is temporarily unavailable.
      } finally {
        busy = false;
      }
    };

    void run();
    const timer = window.setInterval(() => void run(), INTERVAL_MS);
    const onVisible = () => { if (document.visibilityState === "visible") void run(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { stopped = true; window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, []);
  return null;
}
