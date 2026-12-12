// client/src/components/BottomNav.jsx
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageSquare, Users, Compass, UserPlus, User } from "lucide-react";
import { useChat } from "../context/ChatContext";
import { haptic } from "../utils/haptics";
import { triggerRipple } from "../utils/ripple";

const BottomNav = () => {
  const { friendRequests, conversations } = useChat();
  const location = useLocation();
  const navigate = useNavigate();

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const pendingRequests = friendRequests.length;

  const isChatsActive =
    location.pathname === "/dashboard" || location.pathname.startsWith("/dashboard/chat");

  const tabs = [
    { to: "/dashboard",          active: isChatsActive,                                        icon: MessageSquare, label: "Chats",    badge: totalUnread     },
    { to: "/dashboard/friends",  active: location.pathname === "/dashboard/friends",           icon: Users,         label: "Friends",  badge: 0               },
    { to: "/dashboard/discover", active: location.pathname === "/dashboard/discover",          icon: Compass,       label: "Discover", badge: 0               },
    { to: "/dashboard/requests", active: location.pathname === "/dashboard/requests",          icon: UserPlus,      label: "Requests", badge: pendingRequests },
    {
      to: "/dashboard/profile",
      active:
        location.pathname === "/dashboard/profile" ||
        location.pathname === "/dashboard/settings" ||
        location.pathname === "/dashboard/calls",
      icon: User,
      label: "Profile",
      badge: 0
    },
  ];

  const handleTabPress = (e, to, isActive) => {
    triggerRipple(e);
    haptic.light();
    if (isActive && location.pathname === to) {
      // Tap active tab to scroll to top (native Android/social app behavior)
      const scrollable = document.querySelector("main") || document.querySelector(".overflow-y-auto");
      scrollable?.scrollTo?.({ top: 0, behavior: "smooth" });
      return;
    }
    // Keep /dashboard as root history entry so Back from sub-tabs returns to Chats
    const shouldReplace = to !== "/dashboard" && location.pathname !== "/dashboard";
    navigate(to, { replace: shouldReplace });
  };

  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-light-surface dark:bg-dark-sidebar border-t border-light-border dark:border-dark-border flex items-stretch shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
      style={{ height: "calc(60px + env(safe-area-inset-bottom, 0px))", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.active;
        return (
          <button
            key={tab.to}
            type="button"
            aria-label={tab.label}
            onClick={(e) => handleTabPress(e, tab.to, isActive)}
            className={`ripple-surface flex-1 flex flex-col items-center justify-center gap-0.5 relative transition-all active:scale-90 ${
              isActive
                ? "text-primary dark:text-secondary"
                : "text-light-muted dark:text-dark-muted"
            }`}
          >
            <span className={`relative p-1.5 rounded-xl transition-all ${isActive ? "bg-primary/12 dark:bg-secondary/12" : ""}`}>
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 1.8} />
              {tab.badge > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center leading-none">
                  {tab.badge > 99 ? "99+" : tab.badge}
                </span>
              )}
            </span>
            <span className={`text-[9px] font-semibold tracking-wide ${isActive ? "text-primary dark:text-secondary" : ""}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
