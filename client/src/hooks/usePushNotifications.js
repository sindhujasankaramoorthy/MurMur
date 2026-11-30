// client/src/hooks/usePushNotifications.js
import { useState, useEffect, useCallback } from "react";

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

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

      // If no VAPID key configured, use basic notifications without push server
      if (!VAPID_PUBLIC_KEY) {
        setSubscription({ basic: true });
        return true;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly:      true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      setSubscription(sub);

      // Send subscription to backend
      const token = localStorage.getItem("murmur-token");
      if (token) {
        await fetch((import.meta.env.VITE_API_URL || "/api") + "/push/subscribe", {
          method:  "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body:    JSON.stringify(sub),
        }).catch(() => {});
      }
      return true;
    } catch (err) {
      console.error("[Push]", err);
      return false;
    }
  }, []);

  const showLocalNotification = useCallback((title, body, icon = "/favicon.png") => {
    if (permission !== "granted") return;
    navigator.serviceWorker.ready.then((reg) => {
      reg.showNotification(title, {
        body,
        icon,
        badge: "/favicon.png",
        vibrate: [200, 100, 200],
        tag: "murmur-msg",
        renotify: true,
      });
    });
  }, [permission]);

  return { permission, subscription, subscribe, showLocalNotification };
};
