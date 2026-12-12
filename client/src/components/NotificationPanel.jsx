// client/src/components/NotificationPanel.jsx
import React, { useEffect, useRef } from "react";
import { X, Bell, CheckCheck, MessageCircle, UserPlus, Users, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";
import Avatar from "./Avatar";

const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const TYPE_ICON = {
  new_message:    MessageCircle,
  friend_request: UserPlus,
  friend_accepted: Users
};

const NotificationPanel = ({ onClose, mobileOverlay = false }) => {
  const { notifications, unreadCount, markOneRead, markAllRead, deleteNotification } = useNotifications();
  const navigate = useNavigate();
  const panelRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const handleClick = (notif) => {
    if (!notif.isRead) markOneRead(notif._id);
    if (notif.type === "new_message") {
      onClose();
      navigate("/dashboard");
    } else if (notif.type === "friend_request") {
      onClose();
      navigate("/dashboard/requests");
    } else if (notif.type === "friend_accepted") {
      onClose();
      navigate("/dashboard/friends");
    }
  };

  return (
    <div
      ref={panelRef}
      className={
        mobileOverlay
          ? "fixed inset-x-3 top-16 z-50 max-h-[70dvh] flex flex-col rounded-2xl bg-light-surface dark:bg-[#1C1C1E] border border-light-border dark:border-[#262626] shadow-soft-lg animate-in fade-in slide-in-from-top-2 duration-150"
          : "absolute left-full top-0 ml-2 z-50 w-80 max-h-[480px] flex flex-col rounded-2xl bg-light-surface dark:bg-[#1C1C1E] border border-light-border dark:border-[#262626] shadow-soft-lg animate-in fade-in slide-in-from-left-2 duration-150"
      }
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-light-border/60 dark:border-[#262626] flex-shrink-0">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#0095F6]" />
          <span className="text-sm font-bold text-light-main dark:text-white">Notifications</span>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF3040] text-white">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="p-1.5 rounded-lg text-light-muted hover:text-[#0095F6] transition-colors"
              title="Mark all as read"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-light-muted hover:text-light-main dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="overflow-y-auto flex-1">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-light-muted dark:text-[#A8A8A8]">
            <Bell className="w-8 h-8 opacity-30" />
            <p className="text-xs font-medium">No notifications yet</p>
          </div>
        ) : (
          notifications.map((notif) => {
            const Icon = TYPE_ICON[notif.type] || Bell;
            return (
              <div
                key={notif._id}
                className={`group flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-[#262626] ${
                  !notif.isRead ? "bg-[#0095F6]/5" : ""
                }`}
                onClick={() => handleClick(notif)}
              >
                <div className="relative flex-shrink-0">
                  <Avatar
                    src={notif.sender?.profilePicture}
                    alt={notif.sender?.displayName}
                    size={36}
                  />
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0095F6] flex items-center justify-center">
                    <Icon className="w-2.5 h-2.5 text-white" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <p className={`text-xs leading-relaxed ${!notif.isRead ? "font-semibold text-light-main dark:text-white" : "text-light-muted dark:text-[#A8A8A8]"}`}>
                    {notif.message}
                  </p>
                  <p className="text-[10px] text-light-muted dark:text-[#8E8E8E] mt-0.5">
                    {timeAgo(notif.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  {!notif.isRead && (
                    <span className="w-2 h-2 rounded-full bg-[#0095F6]" />
                  )}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); deleteNotification(notif._id); }}
                    className="p-1 rounded-lg text-light-muted hover:text-[#FF3040] transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotificationPanel;
