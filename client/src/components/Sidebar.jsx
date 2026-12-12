// client/src/components/Sidebar.jsx
import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  MessageCircle, Users, Search, Heart,
  Settings, Sun, Moon, LogOut, Bell, PhoneCall
} from "lucide-react";
import Avatar from "./Avatar";
import { useTheme } from "../context/ThemeContext";
import { useChat } from "../context/ChatContext";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import NotificationPanel from "./NotificationPanel";

const Sidebar = () => {
  const { toggleTheme, isDark } = useTheme();
  const { currentUser, friendRequests, conversations } = useChat();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const pendingRequests = friendRequests.length;

  const navItems = [
    { to: "/dashboard",          end: true, label: "Messages", icon: MessageCircle, badge: totalUnread     },
    { to: "/dashboard/discover",            label: "Search",   icon: Search,        badge: 0               },
    { to: "/dashboard/friends",             label: "Friends",  icon: Users,         badge: 0               },
    { to: "/dashboard/calls",               label: "Calls",    icon: PhoneCall,     badge: 0               },
    { to: "/dashboard/requests",            label: "Activity", icon: Heart,         badge: pendingRequests },
    { to: "/dashboard/profile",             label: "Profile",  isProfile: true,     badge: 0               },
    { to: "/dashboard/settings",            label: "Settings", icon: Settings,      badge: 0               },
  ];

  return (
    <aside className="w-[72px] xl:w-[244px] bg-light-surface dark:bg-black border-r border-light-border dark:border-[#262626] flex flex-col h-full select-none flex-shrink-0">
      {/* Brand Wordmark */}
      <div className="px-3 xl:px-6 pt-7 pb-5 flex items-center justify-center xl:justify-start">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-3 group focus:outline-none"
        >
          <div className="xl:hidden w-9 h-9 rounded-xl p-[2px] insta-gradient flex-shrink-0">
            <img src="/favicon.png" alt="MurMur" className="w-full h-full rounded-[10px] object-cover bg-black" />
          </div>
          <span className="hidden xl:block font-wordmark text-[32px] leading-none text-light-main dark:text-white tracking-wide">
            MurMur
          </span>
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 xl:px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center justify-center xl:justify-start gap-4 px-3 py-3 rounded-xl text-[15px] transition-all duration-150 relative group ${
                  isActive
                    ? "font-bold text-light-main dark:text-white bg-black/5 dark:bg-white/10"
                    : "font-normal text-light-main/80 dark:text-[#F5F5F5]/85 hover:bg-black/5 dark:hover:bg-white/[0.06]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.isProfile ? (
                    <div className={`rounded-full ${isActive ? "ring-2 ring-light-main dark:ring-white" : ""}`}>
                      <Avatar
                        src={currentUser?.avatar}
                        alt={currentUser?.displayName || "Profile"}
                        size={24}
                      />
                    </div>
                  ) : (
                    <Icon
                      className="w-6 h-6 flex-shrink-0 transition-transform group-hover:scale-105"
                      strokeWidth={isActive ? 2.5 : 1.8}
                      fill={isActive && item.to === "/dashboard/requests" ? "currentColor" : "none"}
                    />
                  )}
                  <span className="hidden xl:inline truncate">{item.label}</span>

                  {item.badge > 0 && (
                    <span className="hidden xl:flex ml-auto px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#FF3040] text-white">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                  {item.badge > 0 && (
                    <span className="xl:hidden absolute top-2.5 right-3 w-2.5 h-2.5 rounded-full bg-[#FF3040] ring-2 ring-light-surface dark:ring-black" />
                  )}

                  {/* Tooltip for icon-only mode */}
                  <div className="xl:hidden absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-[#262626] text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-lg">
                    {item.label}
                  </div>
                </>
              )}
            </NavLink>
          );
        })}

        {/* Notifications trigger */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications((v) => !v)}
            className={`w-full flex items-center justify-center xl:justify-start gap-4 px-3 py-3 rounded-xl text-[15px] transition-colors relative group ${
              showNotifications
                ? "font-bold text-light-main dark:text-white bg-black/5 dark:bg-white/10"
                : "font-normal text-light-main/80 dark:text-[#F5F5F5]/85 hover:bg-black/5 dark:hover:bg-white/[0.06]"
            }`}
          >
            <Bell className="w-6 h-6 flex-shrink-0 transition-transform group-hover:scale-105" strokeWidth={showNotifications ? 2.5 : 1.8} />
            <span className="hidden xl:inline">Notifications</span>
            {unreadCount > 0 && (
              <span className="hidden xl:flex ml-auto px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#FF3040] text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
            {unreadCount > 0 && (
              <span className="xl:hidden absolute top-2.5 right-3 w-2.5 h-2.5 rounded-full bg-[#FF3040] ring-2 ring-light-surface dark:ring-black" />
            )}
          </button>

          {showNotifications && <NotificationPanel onClose={() => setShowNotifications(false)} />}
        </div>
      </nav>

      {/* Footer */}
      <div className="px-2.5 xl:px-3 py-3 border-t border-light-border dark:border-[#262626] space-y-1">
        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center justify-center xl:justify-start gap-4 px-3 py-2.5 rounded-xl text-sm font-medium text-light-muted dark:text-[#A8A8A8] hover:text-light-main dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/[0.06] transition-colors"
          title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
        >
          {isDark
            ? <Sun  className="w-5 h-5 flex-shrink-0 text-amber-400" />
            : <Moon className="w-5 h-5 flex-shrink-0 text-[#0095F6]" />}
          <span className="hidden xl:inline">{isDark ? "Light appearance" : "Dark appearance"}</span>
        </button>

        {/* Logout */}
        <button
          type="button"
          onClick={() => { logout(); navigate("/login", { replace: true }); }}
          className="w-full flex items-center justify-center xl:justify-start gap-4 px-3 py-2.5 rounded-xl text-sm font-medium text-[#FF3040] hover:bg-rose-500/10 transition-colors"
          title="Log out"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span className="hidden xl:inline">Log out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
