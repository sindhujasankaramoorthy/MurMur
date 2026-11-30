// client/src/components/BottomNav.jsx
import React from "react";
import { NavLink } from "react-router-dom";
import { MessageSquare, Users, Compass, UserPlus, User, PhoneCall } from "lucide-react";
import { useChat } from "../context/ChatContext";

const BottomNav = () => {
  const { friendRequests, conversations } = useChat();
  const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const pendingRequests = friendRequests.length;

  const tabs = [
    { to: "/dashboard",          end: true, icon: MessageSquare, label: "Chats",    badge: totalUnread    },
    { to: "/dashboard/friends",             icon: Users,          label: "Friends",  badge: 0              },
    { to: "/dashboard/calls",               icon: PhoneCall,      label: "Calls",    badge: 0              },
    { to: "/dashboard/requests",            icon: UserPlus,       label: "Requests", badge: pendingRequests},
    { to: "/dashboard/profile",             icon: User,           label: "Profile",  badge: 0              },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-light-surface/95 dark:bg-dark-sidebar/95 backdrop-blur-md border-t border-light-border dark:border-dark-border flex items-stretch"
      style={{ height: "calc(60px + env(safe-area-inset-bottom))", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-0.5 relative transition-colors ${
                isActive
                  ? "text-primary dark:text-secondary"
                  : "text-light-muted dark:text-dark-muted"
              }`
            }
          >
            {({ isActive }) => (
              <>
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
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
};

export default BottomNav;
