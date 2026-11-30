// client/src/components/Sidebar.jsx
import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  MessageSquare, Users, Compass, UserPlus, User,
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

  const totalUnread   = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const pendingRequests = friendRequests.length;

  const navItems = [
    { to: "/dashboard",          end: true, label: "Chats",    icon: MessageSquare, badge: totalUnread     },
    { to: "/dashboard/friends",             label: "Friends",  icon: Users,         badge: 0               },
    { to: "/dashboard/discover",            label: "Discover", icon: Compass,       badge: 0               },
    { to: "/dashboard/calls",               label: "Calls",    icon: PhoneCall,     badge: 0               },
    { to: "/dashboard/requests",            label: "Requests", icon: UserPlus,      badge: pendingRequests  },
    { to: "/dashboard/profile",             label: "Profile",  icon: User,          badge: 0               },
    { to: "/dashboard/settings",            label: "Settings", icon: Settings,      badge: 0               },
  ];

  return (
    <aside className="w-[72px] xl:w-60 bg-light-surface dark:bg-dark-sidebar border-r border-light-border dark:border-dark-border flex flex-col h-full select-none flex-shrink-0">
      {/* Brand */}
      <div className="px-3 xl:px-5 py-5 flex items-center justify-center xl:justify-start gap-3 border-b border-light-border/50 dark:border-dark-border/50">
        <div className="w-9 h-9 rounded-xl overflow-hidden shadow-soft flex-shrink-0">
          <img src="/favicon.png" alt="MurMur" className="w-full h-full object-cover" />
        </div>
        <div className="hidden xl:block">
          <span className="text-lg font-bold tracking-tight text-light-main dark:text-dark-main">
            Ping<span className="text-primary">Up</span>
          </span>
        </div>
      </div>

      {/* User card */}
      <div className="px-2 xl:px-4 py-3">
        <div className="flex items-center justify-center xl:justify-start gap-2.5 p-2 xl:p-3 rounded-2xl bg-light-bg dark:bg-dark-bg">
          <Avatar src={currentUser.avatar} alt={currentUser.displayName} size={34} isOnline showStatus />
          <div className="hidden xl:block overflow-hidden">
            <p className="text-xs font-semibold text-light-main dark:text-dark-main truncate leading-tight">
              {currentUser.displayName}
            </p>
            <p className="text-[10px] text-light-muted dark:text-dark-muted truncate">
              @{currentUser.username}
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 xl:px-3 py-1 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center justify-center xl:justify-start gap-3 px-2 xl:px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 relative group ${
                  isActive
                    ? "bg-primary text-white shadow-soft"
                    : "text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main hover:bg-light-bg dark:hover:bg-dark-bg"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                  <span className="hidden xl:inline">{item.label}</span>
                  {item.badge > 0 && (
                    <span className={`hidden xl:flex ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                      isActive
                        ? "bg-white text-primary"
                        : "bg-primary/15 text-primary dark:bg-primary/30 dark:text-secondary"
                    }`}>
                      {item.badge}
                    </span>
                  )}
                  {item.badge > 0 && (
                    <span className="xl:hidden absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
                  )}
                  {/* Tooltip for icon-only mode */}
                  <div className="xl:hidden absolute left-full ml-2 px-2 py-1 rounded-lg bg-gray-900 dark:bg-gray-700 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-lg">
                    {item.label}
                  </div>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-2 xl:px-3 py-3 border-t border-light-border/50 dark:border-dark-border/50 space-y-0.5 relative">
        {/* Notifications */}
        <button
          onClick={() => setShowNotifications((v) => !v)}
          className={`w-full flex items-center justify-center xl:justify-start gap-3 px-2 xl:px-3 py-2.5 rounded-xl text-sm font-medium transition-colors relative ${
            showNotifications
              ? "bg-primary text-white"
              : "text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main hover:bg-light-bg dark:hover:bg-dark-bg"
          }`}
        >
          <Bell className="w-[18px] h-[18px] flex-shrink-0" />
          <span className="hidden xl:inline">Notifications</span>
          {unreadCount > 0 && (
            <span className={`hidden xl:flex ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
              showNotifications ? "bg-white text-primary" : "bg-primary/15 text-primary dark:bg-primary/30 dark:text-secondary"
            }`}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {showNotifications && <NotificationPanel onClose={() => setShowNotifications(false)} />}

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-center xl:justify-start gap-3 px-2 xl:px-3 py-2.5 rounded-xl text-sm font-medium text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main hover:bg-light-bg dark:hover:bg-dark-bg transition-colors"
          title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
        >
          {isDark
            ? <Sun  className="w-[18px] h-[18px] flex-shrink-0 text-amber-400" />
            : <Moon className="w-[18px] h-[18px] flex-shrink-0 text-primary" />}
          <span className="hidden xl:inline">{isDark ? "Light Mode" : "Dark Mode"}</span>
        </button>

        {/* Logout */}
        <button
          onClick={() => { logout(); navigate("/login"); }}
          className="w-full flex items-center justify-center xl:justify-start gap-3 px-2 xl:px-3 py-2.5 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-[18px] h-[18px] flex-shrink-0" />
          <span className="hidden xl:inline">Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
