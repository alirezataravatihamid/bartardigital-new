const CACHE_NAME = "bartardigital-shell-v17";
const FALLBACK_URL = "/offline";
const FONT_URL = "/fonts/IRANYekanXVF.woff2";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll([FALLBACK_URL, FONT_URL])),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((names) => Promise.all(
      names.filter((name) => name.startsWith("bartardigital-shell-") && name !== CACHE_NAME)
        .map((name) => caches.delete(name)),
    )),
    self.clients.claim(),
  ]));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => (
      (await caches.match(FALLBACK_URL)) || Response.error()
    )));
  } else if (url.pathname === FONT_URL) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
  }
});
