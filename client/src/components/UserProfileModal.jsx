// client/src/components/UserProfileModal.jsx
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X, MessageSquare, Sparkles, MapPin, Calendar,
  Users, ShieldCheck, UserPlus, UserCheck, Loader2, Check
} from "lucide-react";
import Avatar from "./Avatar";
import { useChat } from "../context/ChatContext";
import { useNavigate } from "react-router-dom";
import { consumeOverlayForNavigate } from "../hooks/useBackClose";
import { useSwipeDownDismiss } from "../hooks/useSwipeDownDismiss";

const UserProfileModal = ({ user, isOpen, onClose, onFriendAction }) => {
  const {
    getFriendshipStatus, sendFriendRequest, acceptFriendRequest,
    cancelFriendRequest, startChatWithUser, sentRequests, friendRequests
  } = useChat();
  const navigate = useNavigate();
  const [actionPending, setActionPending] = useState(false);
  const [localStatus, setLocalStatus] = useState(null); // override after action

  useEffect(() => {
    setLocalStatus(null);
    setActionPending(false);
  }, [user?.id, isOpen]);

  const swipeDown = useSwipeDownDismiss({ enabled: Boolean(isOpen && user), onClose });

  if (!isOpen || !user) return null;

  const status = localStatus ?? (user.friendshipStatus || getFriendshipStatus(user.id));

  // Look up real request IDs from context
  const sentReq     = sentRequests.find((r) => r.userId === user.id);
  const receivedReq = friendRequests.find((r) => r.userId === user.id);

  const handleMessage = async () => {
    const convId = await startChatWithUser(user);
    const shouldReplace = consumeOverlayForNavigate();
    onClose();
    navigate(convId ? `/dashboard/chat/${convId}` : "/dashboard", {
      replace: shouldReplace,
      state: { hasInboxBelow: true }
    });
  };

  const doAction = async (fn, newStatus) => {
    setActionPending(true);
    const result = await fn();
    if (result?.success !== false) {
      setLocalStatus(newStatus);
      if (onFriendAction) onFriendAction(user.id, newStatus);
    }
    setActionPending(false);
  };

  const renderActionButton = () => {
    if (status === "self") return null;

    if (status === "friends") {
      return (
        <button
          onClick={handleMessage}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all transform active:scale-95"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Message</span>
        </button>
      );
    }

    if (status === "sent") {
      return (
        <button
          onClick={() => doAction(() => cancelFriendRequest(sentReq?.id), null)}
          disabled={actionPending || !sentReq}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-light-muted text-xs font-semibold transition-all disabled:opacity-60"
        >
          {actionPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          <span>Request Sent</span>
        </button>
      );
    }

    if (status === "received") {
      return (
        <button
          onClick={() => doAction(() => acceptFriendRequest(receivedReq?.id), "friends")}
          disabled={actionPending || !receivedReq}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all transform active:scale-95 disabled:opacity-60"
        >
          {actionPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
          <span>Accept Request</span>
        </button>
      );
    }

    // none / unknown — Add Friend
    return (
      <button
        onClick={() => doAction(() => sendFriendRequest(user), "sent")}
        disabled={actionPending}
        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all transform active:scale-95 disabled:opacity-60"
      >
        {actionPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
        <span>Add Friend</span>
      </button>
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
      style={{ opacity: swipeDown.opacity }}
      onClick={onClose}
      {...swipeDown.handlers}
    >
      <div
        className="bg-light-surface dark:bg-dark-surface rounded-3xl max-w-md w-full border border-light-border dark:border-dark-border shadow-soft-lg overflow-hidden relative animate-android-sheet"
        style={swipeDown.sheetStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Banner Cover */}
        <div className="h-28 bg-gradient-to-r from-primary via-primary-hover to-secondary relative p-4 flex justify-between items-start">
          <span className="px-3 py-1 rounded-full bg-black/20 backdrop-blur-sm text-white text-[11px] font-semibold flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-secondary" />
            <span>{user.category || "Community Member"}</span>
          </span>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 pt-0 relative">
          <div className="flex items-end justify-between -mt-12 mb-3">
            <Avatar
              src={user.avatar}
              alt={user.displayName}
              size={86}
              isOnline={user.isOnline}
              showStatus={true}
              className="ring-4 ring-light-surface dark:ring-dark-surface shadow-soft"
            />
            {renderActionButton()}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-light-main dark:text-dark-main">
                {user.displayName}
              </h3>
              {user.isOnline && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" title="Online" />
              )}
            </div>

            <p className="text-xs font-medium text-light-muted dark:text-dark-muted">
              @{user.username}
            </p>

            <p className="text-xs text-primary font-semibold flex items-center gap-1 pt-0.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  user.isOnline ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />
              {user.statusText || (user.isOnline ? "Active now" : "Offline")}
            </p>
          </div>

          <div className="my-4 p-3.5 rounded-2xl bg-light-bg/70 dark:bg-dark-sidebar/70 border border-light-border/60 dark:border-dark-border/60">
            <p className="text-xs text-light-main dark:text-dark-main leading-relaxed">
              "{user.bio || "Hello there! I am using MurMur to connect with friends."}"
            </p>
          </div>

          <div className="space-y-2 text-xs divide-y divide-light-border/60 dark:divide-dark-border/60 pt-1">
            {user.location && (
              <div className="flex items-center justify-between py-2 text-light-muted dark:text-dark-muted">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary" /> Location
                </span>
                <span className="font-semibold text-light-main dark:text-dark-main">
                  {user.location}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between py-2 text-light-muted dark:text-dark-muted">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-primary" /> Mutual Friends
              </span>
              <span className="font-semibold text-light-main dark:text-dark-main">
                {user.mutualFriends ?? 0} mutual connections
              </span>
            </div>

            <div className="flex items-center justify-between py-2 text-light-muted dark:text-dark-muted">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary" /> Member Since
              </span>
              <span className="font-semibold text-light-main dark:text-dark-main">
                {user.joinedDate || "MurMur Pioneer"}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 text-light-muted dark:text-dark-muted">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Direct Messaging
              </span>
              <span className="font-semibold text-emerald-500">
                Encrypted & Verified
              </span>
            </div>
          </div>

          <div className="pt-4 mt-2">
            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-2xl bg-light-bg dark:bg-dark-sidebar hover:bg-light-border/40 text-xs font-semibold text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main transition-colors"
            >
              Close Profile
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default UserProfileModal;
