"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/Icon";

export function NetworkStatus() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, []);
  if (!offline) return null;
  return <div className="networkOfflineOverlay" role="alert" aria-live="assertive">
    <section className="networkOfflineCard">
      <Logo />
      <div className="networkOfflineIcon"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 25c12-11 32-11 44 0M18 34c8-7 20-7 28 0M27 44c3-3 7-3 10 0"/><path d="M9 9l46 46"/></svg></div>
      <small>اتصال به اینترنت قطع شده</small>
      <h2>اینترنتت رو بررسی کن</h2>
      <p>برای ادامه خرید و دریافت آخرین قیمت و موجودی، اتصال اینترنت لازم است. به محض وصل شدن اینترنت این پیام خودکار بسته می‌شود.</p>
      <button type="button" onClick={() => location.reload()}><Icon name="refresh" /> تلاش دوباره</button>
    </section>
  </div>;
}
