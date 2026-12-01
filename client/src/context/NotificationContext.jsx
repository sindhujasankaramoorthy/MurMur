// client/src/context/NotificationContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "./SocketContext";
import { useAuth } from "./AuthContext";
import api from "../api/client";
import { usePushNotifications, syncPushSubscription } from "../hooks/usePushNotifications";
import { getNotifSettings } from "../pages/Settings";
import { getActiveConvId } from "../utils/activeConv";

const NotificationContext = createContext();
export const useNotifications = () => useContext(NotificationContext);

// Web Audio beep
const beep = () => {
  try {
    const ctx  = new (window.AudioContext || window.webkitAudioContext)();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.35);
  } catch {}
};

export const NotificationProvider = ({ children }) => {
  const { socket }        = useSocket();
  const { isAuthenticated, authUser } = useAuth();
  const [notifications,   setNotifications] = useState([]);
  const [unreadCount,     setUnreadCount]   = useState(0);
  const { showLocalNotification } = usePushNotifications();
  const navigateRef = useRef(null);

  // ── Fetch on mount ───────────────────────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get("/notifications?limit=30");
      if (res.success) setNotifications(res.notifications || []);
    } catch { /* ignore */ }
  }, [isAuthenticated]);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get("/notifications/unread-count");
      if (res.success) setUnreadCount(res.count);
    } catch { /* ignore */ }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) { setNotifications([]); setUnreadCount(0); return; }
    fetchNotifications();
    fetchUnreadCount();
    // Re-bind this device's push subscription to whoever is logged in now
    syncPushSubscription().catch(() => {});
  }, [isAuthenticated, fetchNotifications, fetchUnreadCount]);

  // ── Handle service worker notificationclick → navigate to conversation ───────
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const handler = (event) => {
      const { type, url } = event.data || {};
      if (type === "NOTIFICATION_CLICK" && url && navigateRef.current) {
        navigateRef.current(url);
      }
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, []);

  // ── Real-time socket listeners ───────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // notification event (from server for friend requests, missed calls, etc.)
    const onNotification = (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 50));
      setUnreadCount((n) => n + 1);
      // Messages get their sound + OS alert from onNewMessage; alerting here too would duplicate them
      if (notif.type === "new_message") return;

      const ns = getNotifSettings();
      if (ns.soundAlerts && document.visibilityState === "visible") beep();
      if (ns.desktopNotifications && document.hidden) {
        const title = notif.type === "missed_call" ? "Missed call"
          : notif.type === "friend_request" ? "Friend request"
          : notif.type === "friend_accepted" ? "Friend request accepted"
          : "MurMur";
        const convId = notif.type === "missed_call" ? notif.relatedId?.toString() : null;
        showLocalNotification(title, notif.message || "You have a new notification", {
          icon: notif.sender?.profilePicture,
          tag:  `murmur-${notif.type}`,
          url:  convId ? `/dashboard/chat?conv=${convId}` : notif.type?.startsWith("friend") ? "/dashboard/requests" : "/dashboard"
        });
      }
    };
    socket.on("notification", onNotification);

    // new_message event: for sound + background notification (ticks/UI handled by ChatContext)
    const onNewMessage = (msg) => {
      // Ignore own messages
      if (msg.sender?._id === authUser?.id || msg.sender === authUser?.id) return;

      const ns = getNotifSettings();
      const convId = msg.conversationId?.toString();
      const isViewingConv = document.visibilityState === "visible" && convId && getActiveConvId() === convId;

      // Sound: play when visible and not in that exact conversation
      if (ns.soundAlerts && document.visibilityState === "visible" && !isViewingConv) beep();

      // OS notification: when hidden. Same tag as the server push, so one chat = one notification.
      if (ns.desktopNotifications && document.hidden && msg.messageType !== "call") {
        const senderName = msg.sender?.displayName || "Someone";
        const text = ns.messagePreview && msg.content
          ? (msg.content.length > 60 ? msg.content.slice(0, 60) + "…" : msg.content)
          : "Sent you a message";
        showLocalNotification(senderName, text, {
          icon: msg.sender?.profilePicture,
          tag:  `murmur-msg-${convId}`,
          url:  `/dashboard/chat?conv=${convId}`
        });
      }
    };
    socket.on("new_message", onNewMessage);

    return () => {
      socket.off("notification",  onNotification);
      socket.off("new_message",   onNewMessage);
    };
  }, [socket, showLocalNotification, authUser]);

  // ── CRUD helpers ─────────────────────────────────────────────────────────────
  const markOneRead = useCallback(async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch { /* ignore */ }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch { /* ignore */ }
  }, []);

  const deleteNotification = useCallback(async (id) => {
    try {
      const target = notifications.find((n) => n._id === id);
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.isRead) setUnreadCount((c) => Math.max(0, c - 1));
    } catch { /* ignore */ }
  }, [notifications]);

  // NavigateRef accessor — wired from App.jsx
  const setNavigate = useCallback((fn) => { navigateRef.current = fn; }, []);

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      markOneRead,
      markAllRead,
      deleteNotification,
      fetchNotifications,
      setNavigate
    }}>
      {children}
    </NotificationContext.Provider>
  );
};
