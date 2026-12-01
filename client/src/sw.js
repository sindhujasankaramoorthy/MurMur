// client/src/sw.js — Custom service worker (injected by vite-plugin-pwa)
// Workbox injects the precache manifest at this comment:
import { precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Take over as soon as a new version is deployed instead of waiting for every window to
// close; installed apps then load the new build on their next launch. Only Workbox caches
// are replaced — localStorage (login session, settings) is untouched.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// One notification per chat that lists the latest messages instead of replacing them
const showStacked = async (registration, title, options) => {
  if (!options.tag?.startsWith("murmur-msg-")) return registration.showNotification(title, options);
  const [prev] = await registration.getNotifications({ tag: options.tag });
  const lines = [...(prev?.data?.lines || []), options.body].slice(-6);
  const total = (prev?.data?.count || 0) + 1;
  return registration.showNotification(total > 1 ? `${title} (${total} messages)` : title, {
    ...options,
    body: lines.join("\n"),
    data: { ...options.data, lines, count: total }
  });
};

// ── Push notification handler ─────────────────────────────────────────────────
self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data;
  try { data = event.data.json(); } catch { return; }

  const { title, body, icon, type, url, conversationId } = data;

  const options = {
    body:    body || "You have a new notification",
    icon:    icon || "/icons/icon-192.png",
    badge:   "/icons/icon-192.png",
    vibrate: [200, 100, 200],
    tag:     type === "incoming_call" ? "murmur-call" : `murmur-msg-${conversationId || ""}`,
    renotify: true,
    data:    { url: url || "/dashboard", conversationId, type }
  };

  // Tapping opens the app, which shows the ringing call to accept or decline
  if (type === "incoming_call") options.requireInteraction = true;

  event.waitUntil(showStacked(self.registration, title || "MurMur", options));
});

// ── Notification click handler ────────────────────────────────────────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const { action } = event;
  const { url, type } = event.notification.data || {};

  // For call actions we just open the app — the CallContext handles accept/decline
  const targetUrl = url || "/dashboard";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      // Focus existing window if already open
      for (const client of windowClients) {
        const clientUrl = new URL(client.url);
        const origin = self.registration.scope.replace(/\/$/, "");
        if (client.url.startsWith(origin) && "focus" in client) {
          client.focus();
          client.postMessage({ type: "NOTIFICATION_CLICK", url: targetUrl, action });
          return;
        }
      }
      // Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// ── Background sync (keep SW alive) ──────────────────────────────────────────
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
