"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";
import { enableWebPush } from "@/lib/push";

export function PushBootstrap() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const refresh = () => {
      const authenticated = Boolean(window.localStorage.getItem("bd_customer_token"));
      const optedIn = window.localStorage.getItem("bd_push_enabled_storefront") === "1";
      if (!authenticated || !optedIn || !("Notification" in window) || Notification.permission !== "granted") return;
      void enableWebPush("storefront", api.registerDevice).catch(() => undefined);
    };
    refresh();
    window.addEventListener("bd-customer-auth", refresh as EventListener);
    return () => window.removeEventListener("bd-customer-auth", refresh as EventListener);
  }, []);
  return null;
}
