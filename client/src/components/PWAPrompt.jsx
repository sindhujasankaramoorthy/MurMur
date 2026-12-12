// client/src/components/PWAPrompt.jsx
// Shows an install banner (web browser only, hidden in TWA/standalone) + asks for notification permission
import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Download, Bell, X, Smartphone } from "lucide-react";
import { usePushNotifications } from "../hooks/usePushNotifications";

const isRunningAsApp = () => {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true ||
    document.referrer?.startsWith("android-app://")
  );
};

const PWAPrompt = () => {
  const location = useLocation();
  const [showInstall, setShowInstall]     = useState(false);
  const [showNotifAsk, setShowNotifAsk]   = useState(false);
  const { subscribe }                     = usePushNotifications();
  const deferredRef = useRef(null);

  // Never cover active chat conversations, auth screens, or onboarding
  const isSuppressRoute =
    location.pathname.startsWith("/dashboard/chat/") ||
    location.pathname === "/dashboard/settings" ||
    location.pathname === "/dashboard/calls" ||
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname === "/forgot-password" ||
    location.pathname === "/setup-profile" ||
    location.pathname === "/onboarding" ||
    !location.pathname.startsWith("/dashboard");

  // Capture the browser's beforeinstallprompt event (skip when already inside TWA/PWA)
  useEffect(() => {
    if (isRunningAsApp()) return;
    const handler = (e) => {
      e.preventDefault();
      deferredRef.current = e;
      const neverShow = localStorage.getItem("murmur-pwa-dismissed");
      if (!neverShow) setShowInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // After SW is ready, ask for notification permission if not yet decided
  useEffect(() => {
    if (!("Notification" in window)) return;
    const asked = localStorage.getItem("murmur-notif-asked");
    if (asked) return;
    const t = setTimeout(() => {
      if (Notification.permission === "default") setShowNotifAsk(true);
    }, 4000);
    return () => clearTimeout(t);
  }, []);

  const handleInstall = async () => {
    if (!deferredRef.current) return;
    deferredRef.current.prompt();
    const { outcome } = await deferredRef.current.userChoice;
    if (outcome === "accepted") setShowInstall(false);
    deferredRef.current = null;
  };

  const handleDismissInstall = () => {
    setShowInstall(false);
    localStorage.setItem("murmur-pwa-dismissed", "1");
  };

  const handleAllowNotif = async () => {
    setShowNotifAsk(false);
    localStorage.setItem("murmur-notif-asked", "1");
    await subscribe();
  };

  const handleDenyNotif = () => {
    setShowNotifAsk(false);
    localStorage.setItem("murmur-notif-asked", "1");
  };

  if (isSuppressRoute) return null;

  if (showNotifAsk && !showInstall) {
    return (
      <div className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-sm animate-in slide-in-from-bottom-4 duration-300">
        <div className="bg-light-surface dark:bg-[#1C1C1E] border border-light-border dark:border-[#262626] rounded-2xl shadow-soft-lg p-4 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-[#0095F6]/15 flex-shrink-0">
            <Bell className="w-5 h-5 text-[#0095F6]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-light-main dark:text-white">Turn on notifications</p>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8] mt-0.5">Get notified when friends message or call you.</p>
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleAllowNotif}
                className="px-4 py-1.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-colors"
              >
                Allow
              </button>
              <button
                onClick={handleDenyNotif}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-light-muted dark:text-[#A8A8A8] hover:bg-black/5 dark:hover:bg-[#262626] transition-colors"
              >
                Not now
              </button>
            </div>
          </div>
          <button onClick={handleDenyNotif} className="p-1.5 rounded-lg text-light-muted hover:text-light-main dark:hover:text-white" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (showInstall) {
    return (
      <div className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-sm animate-in slide-in-from-bottom-4 duration-300">
        <div className="bg-light-surface dark:bg-[#1C1C1E] border border-light-border dark:border-[#262626] rounded-2xl shadow-soft-lg p-4 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-[#0095F6]/15 flex-shrink-0">
            <Smartphone className="w-5 h-5 text-[#0095F6]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-light-main dark:text-white">Install MurMur</p>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8] mt-0.5">Add to your home screen for the full app experience.</p>
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleInstall}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Install
              </button>
              <button
                onClick={handleDismissInstall}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-light-muted dark:text-[#A8A8A8] hover:bg-black/5 dark:hover:bg-[#262626] transition-colors"
              >
                Not now
              </button>
            </div>
          </div>
          <button onClick={handleDismissInstall} className="p-1.5 rounded-lg text-light-muted hover:text-light-main dark:hover:text-white" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default PWAPrompt;
