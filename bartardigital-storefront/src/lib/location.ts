export interface StoreLocation { province: string; city: string; }
const KEY = "bd_shipping_location";

export function getStoredLocation(): StoreLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || "null") as StoreLocation | null;
    return parsed?.province && parsed?.city ? parsed : null;
  } catch { return null; }
}

export function storeLocation(value: StoreLocation): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(value));
  document.cookie = `bd_city=${encodeURIComponent(value.city)}; path=/; max-age=31536000; samesite=lax`;
  document.cookie = `bd_province=${encodeURIComponent(value.province)}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new CustomEvent("bd-location-change", { detail: value }));
}
