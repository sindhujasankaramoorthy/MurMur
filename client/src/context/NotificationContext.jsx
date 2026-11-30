// client/src/context/NotificationContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useSocket } from "./SocketContext";
import { useAuth } from "./AuthContext";
import api from "../api/client";
import { usePushNotifications } from "../hooks/usePushNotifications";

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const { socket } = useSocket();
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { showLocalNotification } = usePushNotifications();

  // ── Fetch on mount (authenticated) ────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await api.get("/notifications?limit=30");
      if (data.success) setNotifications(data.notifications || []);
    } catch { /* ignore */ }
  }, [isAuthenticated]);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await api.get("/notifications/unread-count");
      if (data.success) setUnreadCount(data.count);
    } catch { /* ignore */ }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    fetchNotifications();
    fetchUnreadCount();
  }, [isAuthenticated, fetchNotifications, fetchUnreadCount]);

  // ── Real-time socket listener ─────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;
    const handler = (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 50));
      setUnreadCount((n) => n + 1);
      // Fire OS notification when app is hidden or minimised
      if (document.visibilityState === "hidden" || document.hidden) {
        const title = notif.senderName ? `New message from ${notif.senderName}` : "New message";
        const body  = notif.message || notif.body || "You have a new message";
        showLocalNotification(title, body, notif.senderAvatar || "/favicon.png");
      }
    };
    socket.on("notification", handler);
    // Also fire on new chat messages when app is backgrounded
    const msgHandler = (msg) => {
      if (document.visibilityState === "hidden" || document.hidden) {
        const sender = msg.senderName || "Someone";
        const text   = msg.content
          ? (msg.content.length > 60 ? msg.content.slice(0, 60) + "…" : msg.content)
          : "Sent you a message";
        showLocalNotification(`${sender} messaged you`, text);
      }
    };
    socket.on("new_message", msgHandler);
    return () => {
      socket.off("notification", handler);
      socket.off("new_message", msgHandler);
    };
  }, [socket, showLocalNotification]);

  // ── CRUD helpers ──────────────────────────────────────────────────────────
  const markOneRead = useCallback(async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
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

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      markOneRead,
      markAllRead,
      deleteNotification,
      fetchNotifications
    }}>
      {children}
    </NotificationContext.Provider>
  );
};
