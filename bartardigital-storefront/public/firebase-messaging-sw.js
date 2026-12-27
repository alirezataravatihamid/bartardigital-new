importScripts("/sw.js");

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { notification: { title: "برتر دیجیتال", body: event.data?.text() || "اعلان جدید" } }; }
  const notification = payload.notification || {};
  const data = payload.data || {};
  event.waitUntil(self.registration.showNotification(notification.title || data.title || "برتر دیجیتال", {
    body: notification.body || data.body || "اعلان جدید",
    icon: "/icon.svg",
    badge: "/icon.svg",
    data: { url: data.action_url || "/account/notifications" },
    dir: "rtl",
    lang: "fa",
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const client of list) { if ("focus" in client) { client.navigate(url); return client.focus(); } }
    return clients.openWindow(url);
  }));
});
