"use client";

import { useEffect } from "react";
import { api, getAccessToken } from "@/lib/api";
import { enableWebPush } from "@/lib/push";

export function PushBootstrap() {
  useEffect(() => {
    if (!getAccessToken() || !("Notification" in window) || Notification.permission !== "granted") return;
    const appName = process.env.NEXT_PUBLIC_PANEL_MODE === "seller" ? "seller" : "admin";
    if (window.localStorage.getItem(`bd_push_enabled_${appName}`) !== "1") return;
    void enableWebPush(appName, (token) => api("/devices", {
      method: "POST",
      body: JSON.stringify({ platform: "web", app_name: appName, token, device_name: navigator.userAgent.slice(0, 140) }),
    })).catch(() => undefined);
  }, []);
  return null;
}
