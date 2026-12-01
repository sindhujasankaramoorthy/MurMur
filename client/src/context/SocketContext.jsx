// client/src/context/SocketContext.jsx
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext();

// When VITE_SOCKET_URL / VITE_API_URL are set use them; otherwise connect to
// the same origin so Vite's /socket.io proxy works for LAN / phone testing.
const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, "")
    : window.location.origin);

export const SocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const socketRef = useRef(null);
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());

  useEffect(() => {
    if (!isAuthenticated) {
      // Clean up if user logs out
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setIsConnected(false);
        setOnlineUserIds(new Set());
      }
      return;
    }

    const token = localStorage.getItem("murmur-token");
    if (!token) return;

    // Keep retrying forever (capped backoff): a phone can be offline for minutes
    const instance = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnectionDelay: 1500,
      reconnectionDelayMax: 10000
    });

    instance.on("connect", () => {
      setIsConnected(true);
    });

    instance.on("disconnect", () => {
      setIsConnected(false);
    });

    // The server sends the full list of online friends on every (re)connect
    instance.on("online_users", (ids) => {
      setOnlineUserIds(new Set(Array.isArray(ids) ? ids : []));
    });

    instance.on("user_online", (userId) => {
      setOnlineUserIds((prev) => new Set([...prev, userId]));
    });

    instance.on("user_offline", (userId) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    });

    socketRef.current = instance;
    setSocket(instance);

    // Don't wait for the backoff timer when the network or the app comes back
    const reconnectNow = () => {
      if (!instance.connected && navigator.onLine) instance.connect();
    };
    const onVisible = () => { if (document.visibilityState === "visible") reconnectNow(); };
    window.addEventListener("online", reconnectNow);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("online", reconnectNow);
      document.removeEventListener("visibilitychange", onVisible);
      instance.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, onlineUserIds }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
};
