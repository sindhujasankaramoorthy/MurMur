// client/src/hooks/usePushNotifications.js
import { useState, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64  = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw     = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// Register this device's push subscription for the logged-in user (no permission prompt)
export const syncPushSubscription = async () => {
  if (!pushSupported() || Notification.permission !== "granted") return null;
  const token = localStorage.getItem("murmur-token");
  if (!token) return null;

  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const res = await fetch(`${API_BASE}/push/vapid-public-key`);
    const { publicKey } = await res.json();
    if (!publicKey) return null;
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
  }
  await fetch(`${API_BASE}/push/subscribe`, {
    method:  "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body:    JSON.stringify(sub)
  });
  return sub;
};

// On logout: stop this device receiving the account's pushes
export const detachPushSubscription = async (token) => {
  if (!pushSupported() || !token) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await fetch(`${API_BASE}/push/unsubscribe`, {
      method:  "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body:    JSON.stringify({ endpoint: sub.endpoint })
    });
  } catch { /* best effort */ }
};

export const usePushNotifications = () => {
  const [permission, setPermission] = useState(
    "Notification" in window ? Notification.permission : "unsupported"
  );

  const subscribe = useCallback(async () => {
    if (!pushSupported()) return false;
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") return false;
      await syncPushSubscription();
      return true;
    } catch (err) {
      console.error("[Push]", err);
      return false;
    }
  }, []);

  // tag groups notifications (one per chat); url is opened when the notification is tapped
  const showLocalNotification = useCallback((title, body, { icon, tag = "murmur-msg", url = "/dashboard" } = {}) => {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    navigator.serviceWorker.ready.then(async (reg) => {
      // Chat notifications stack: keep earlier lines of the same chat (same format as sw.js)
      let lines = [body];
      let count = 1;
      if (tag.startsWith("murmur-msg-")) {
        const [prev] = await reg.getNotifications({ tag });
        lines = [...(prev?.data?.lines || []), body].slice(-6);
        count = (prev?.data?.count || 0) + 1;
      }
      await reg.showNotification(count > 1 ? `${title} (${count} messages)` : title, {
        body:     lines.join("\n"),
        icon:     icon || "/icons/icon-192.png",
        badge:    "/icons/icon-192.png",
        vibrate:  [200, 100, 200],
        tag,
        renotify: true,
        data:     { url, lines, count }
      });
    }).catch(() => {});
  }, []);

  return { permission, subscribe, showLocalNotification };
};
