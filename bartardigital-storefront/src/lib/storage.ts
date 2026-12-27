"use client";

import { useCallback, useSyncExternalStore } from "react";

const changeEvent = "bd-storage-change";
export function readStoredValue(key: string): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}
export function writeStoredValue(key: string, value: string) {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    return false;
  }
  window.dispatchEvent(new CustomEvent(changeEvent));
  return true;
}
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(changeEvent, listener);
  window.addEventListener("bd-compare-change", listener);
  window.addEventListener("bd-customer-auth", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("bd-compare-change", listener);
    window.removeEventListener("bd-customer-auth", listener);
  };
}
const serverSnapshot = () => "";
export function useStoredValue(key: string) {
  return useSyncExternalStore(
    subscribe,
    useCallback(() => readStoredValue(key), [key]),
    serverSnapshot,
  );
}
export function parseStoredIds(value: string): string[] {
  try {
    const ids: unknown = JSON.parse(value || "[]");
    return Array.isArray(ids)
      ? Array.from(
          new Set(ids.filter((id): id is string => typeof id === "string")),
        ).slice(0, 4)
      : [];
  } catch {
    return [];
  }
}
