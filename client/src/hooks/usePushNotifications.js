// client/src/hooks/usePushNotifications.js
import { useState, useEffect, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64  = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw     = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export const usePushNotifications = () => {
  const [permission, setPermission] = useState(
    "Notification" in window ? Notification.permission : "unsupported"
  );
  const [subscription, setSubscription] = useState(null);

  const subscribe = useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;

    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") return false;

      const reg = await navigator.serviceWorker.ready;

      // Fetch VAPID public key from server
      let applicationServerKey;
      try {
        const res = await fetch(`${API_BASE}/push/vapid-public-key`);
        const data = await res.json();
        if (data.publicKey) applicationServerKey = urlBase64ToUint8Array(data.publicKey);
      } catch { /* no VAPID configured */ }

      if (!applicationServerKey) {
        // Basic local notifications without push server
        setSubscription({ basic: true });
        return true;
      }

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
      }
      setSubscription(sub);

      // Send subscription to backend
      const token = localStorage.getItem("murmur-token");
      if (token) {
        fetch(`${API_BASE}/push/subscribe`, {
          method:  "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body:    JSON.stringify(sub)
        }).catch(() => {});
      }
      return true;
    } catch (err) {
      console.error("[Push]", err);
      return false;
    }
  }, []);

  const showLocalNotification = useCallback((title, body, icon = "/icons/icon-192.png") => {
    if (permission !== "granted") return;
    navigator.serviceWorker.ready.then((reg) => {
      reg.showNotification(title, {
        body,
        icon,
        badge:   "/icons/icon-192.png",
        vibrate: [200, 100, 200],
        tag:     "murmur-msg",
        renotify: true,
        data:    { url: "/dashboard" }
      });
    }).catch(() => {});
  }, [permission]);

  return { permission, subscription, subscribe, showLocalNotification };
};
