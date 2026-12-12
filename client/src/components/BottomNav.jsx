// client/src/components/BottomNav.jsx
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageCircle, Search, Users, Heart } from "lucide-react";
import { useChat } from "../context/ChatContext";
import Avatar from "./Avatar";

const BottomNav = () => {
  const { friendRequests, conversations, currentUser } = useChat();
  const location = useLocation();
  const navigate = useNavigate();

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const pendingRequests = friendRequests.length;

  const isChatsActive =
    location.pathname === "/dashboard" || location.pathname.startsWith("/dashboard/chat");

  const tabs = [
    {
      to: "/dashboard",
      active: isChatsActive,
      icon: MessageCircle,
      label: "Messages",
      badge: totalUnread,
    },
    {
      to: "/dashboard/discover",
      active: location.pathname === "/dashboard/discover",
      icon: Search,
      label: "Discover",
      badge: 0,
    },
    {
      to: "/dashboard/friends",
      active: location.pathname === "/dashboard/friends",
      icon: Users,
      label: "Friends",
      badge: 0,
    },
    {
      to: "/dashboard/requests",
      active: location.pathname === "/dashboard/requests",
      icon: Heart,
      label: "Activity",
      badge: pendingRequests,
    },
    {
      to: "/dashboard/profile",
      active:
        location.pathname === "/dashboard/profile" ||
        location.pathname === "/dashboard/settings" ||
        location.pathname === "/dashboard/calls",
      isProfile: true,
      label: "Profile",
      badge: 0,
    },
  ];

  const handleTabPress = (to, isActive) => {
    if (isActive && location.pathname === to) return;
    // Keep /dashboard as the root entry in history so Back from sub-tabs returns to Chats inbox
    const shouldReplace = to !== "/dashboard" && location.pathname !== "/dashboard";
    navigate(to, { replace: shouldReplace });
  };

  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-light-surface/95 dark:bg-black/95 backdrop-blur-md border-t border-light-border dark:border-[#262626] flex items-stretch"
      style={{
        height: "calc(54px + env(safe-area-inset-bottom, 0px))",
        paddingBottom: "env(safe-area-inset-bottom, 0px)"
      }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.to}
            type="button"
            onClick={() => handleTabPress(tab.to, tab.active)}
            aria-label={tab.label}
            aria-current={tab.active ? "page" : undefined}
            className={`flex-1 min-w-[44px] min-h-[44px] flex items-center justify-center relative transition-transform active:scale-90 ${
              tab.active
                ? "text-light-main dark:text-white"
                : "text-light-muted dark:text-[#A8A8A8]"
            }`}
          >
            {tab.isProfile ? (
              <div
                className={`rounded-full p-[1.5px] transition-all ${
                  tab.active ? "ring-2 ring-light-main dark:ring-white" : ""
                }`}
              >
                <Avatar
                  src={currentUser?.avatar}
                  alt={currentUser?.displayName || "Profile"}
                  size={26}
                />
              </div>
            ) : (
              <span className="relative flex items-center justify-center">
                <Icon
                  className="w-6 h-6"
                  strokeWidth={tab.active ? 2.4 : 1.8}
                  fill={tab.active && tab.to === "/dashboard/requests" ? "currentColor" : "none"}
                />
                {tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-[#FF3040] text-white text-[10px] font-bold flex items-center justify-center leading-none border border-light-surface dark:border-black">
                    {tab.badge > 99 ? "99+" : tab.badge}
                  </span>
                )}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
