const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";
const API_ORIGIN = (() => {
  try { return new URL(API_URL).origin; } catch { return "http://127.0.0.1:8000"; }
})();
const MEDIA_ORIGIN = process.env.NEXT_PUBLIC_MEDIA_URL || API_ORIGIN;

export function resolveMediaUrl(value?: string | null, thumbnail = false): string | undefined {
  if (!value) return undefined;
  const raw = String(value).trim();
  if (!raw) return undefined;
  if (raw.startsWith("data:") || raw.startsWith("blob:")) return raw;

  const demo = raw.match(/(?:https?:\/\/(?:127\.0\.0\.1|localhost):8000)?\/demo\/products\/(\d{2}\.jpg)(?:\?.*)?$/i);
  if (demo) {
    return thumbnail
      ? `/theme/img/product-thumbnails/${demo[1].replace(/\.jpg$/i, ".webp")}`
      : `/legacy/img/product-gallery/${demo[1]}`;
  }

  if (raw.startsWith("/theme/") || raw.startsWith("/legacy/") || raw.startsWith("/icon")) return raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      if (["127.0.0.1", "localhost"].includes(parsed.hostname)) return `${MEDIA_ORIGIN}${parsed.pathname}${parsed.search}`;
    } catch { /* keep original URL */ }
    return raw;
  }

  if (raw.startsWith("/storage/") || raw.startsWith("/uploads/") || raw.startsWith("/media/") || raw.startsWith("/demo/")) return `${MEDIA_ORIGIN}${raw}`;
  if (/^(storage|uploads|media|demo)\//i.test(raw)) return `${MEDIA_ORIGIN}/${raw}`;
  return raw.startsWith("/") ? raw : `${MEDIA_ORIGIN}/${raw}`;
}
