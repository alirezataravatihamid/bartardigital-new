"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { currentUser } from "@/lib/api";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(pathname === "/login");

  useEffect(() => {
    if (pathname === "/login") {
      const timer = window.setTimeout(() => setReady(true), 0);
      return () => window.clearTimeout(timer);
    }

    const token = window.localStorage.getItem("bd_token") ?? window.sessionStorage.getItem("bd_token");
    if (!token) {
      router.replace("/login");
      return;
    }

    currentUser()
      .then(() => setReady(true))
      .catch(() => {
        window.localStorage.removeItem("bd_token");
        window.sessionStorage.removeItem("bd_token");
        router.replace("/login");
      });
  }, [pathname, router]);

  if (!ready) {
    return (
      <div className="authLoading" aria-live="polite">
        <span className="spinner" />
        <p>در حال آماده‌سازی محیط برتر دیجیتال…</p>
      </div>
    );
  }

  return <>{children}</>;
}
