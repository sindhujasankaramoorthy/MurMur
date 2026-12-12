// client/src/components/UserProfileModal.jsx
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X, MessageCircle, Sparkles, MapPin, Calendar,
  Users, ShieldCheck, UserPlus, UserCheck, Loader2, Check
} from "lucide-react";
import Avatar from "./Avatar";
import { useChat } from "../context/ChatContext";
import { useNavigate } from "react-router-dom";
import { consumeOverlayForNavigate } from "../hooks/useBackClose";

const UserProfileModal = ({ user, isOpen, onClose, onFriendAction }) => {
  const {
    getFriendshipStatus, sendFriendRequest, acceptFriendRequest,
    cancelFriendRequest, startChatWithUser, sentRequests, friendRequests
  } = useChat();
  const navigate = useNavigate();
  const [actionPending, setActionPending] = useState(false);
  const [localStatus, setLocalStatus] = useState(null);

  useEffect(() => {
    setLocalStatus(null);
    setActionPending(false);
  }, [user?.id, isOpen]);

  if (!isOpen || !user) return null;

  const status = localStatus ?? (user.friendshipStatus || getFriendshipStatus(user.id));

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
          type="button"
          onClick={handleMessage}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-all active:scale-95"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Message</span>
        </button>
      );
    }

    if (status === "sent") {
      return (
        <button
          type="button"
          onClick={() => doAction(() => cancelFriendRequest(sentReq?.id), null)}
          disabled={actionPending || !sentReq}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-received dark:bg-[#262626] border border-light-border dark:border-[#363636] text-light-muted dark:text-[#A8A8A8] text-xs font-semibold transition-all disabled:opacity-60"
        >
          {actionPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          <span>Requested</span>
        </button>
      );
    }

    if (status === "received") {
      return (
        <button
          type="button"
          onClick={() => doAction(() => acceptFriendRequest(receivedReq?.id), "friends")}
          disabled={actionPending || !receivedReq}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-all active:scale-95 disabled:opacity-60"
        >
          {actionPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
          <span>Confirm</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => doAction(() => sendFriendRequest(user), "sent")}
        disabled={actionPending}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-all active:scale-95 disabled:opacity-60"
      >
        {actionPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
        <span>Follow</span>
      </button>
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-light-surface dark:bg-[#1C1C1E] rounded-t-3xl sm:rounded-2xl max-w-md w-full border-t sm:border border-light-border dark:border-[#262626] shadow-2xl overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Instagram dark banner */}
        <div className="h-20 insta-gradient relative px-4 pt-3.5 flex justify-between items-start">
          <span className="px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-sm text-white text-[11px] font-semibold flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            <span>{user.category || "MurMur Profile"}</span>
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-black/35 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/55 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 pt-0 relative">
          <div className="flex items-end justify-between -mt-10 mb-3">
            <Avatar
              src={user.avatar}
              alt={user.displayName}
              size={82}
              isOnline={user.isOnline}
              showStatus={true}
              hasRing={user.isOnline}
              className="rounded-full ring-[3px] ring-light-surface dark:ring-[#1C1C1E]"
            />
            {renderActionButton()}
          </div>

          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-light-main dark:text-white">
              {user.displayName}
            </h3>
            <p className="text-xs font-medium text-light-muted dark:text-[#A8A8A8]">
              @{user.username}
            </p>
            <p className={`text-xs font-medium pt-0.5 flex items-center gap-1.5 ${
              user.isOnline ? "text-[#1CD14F]" : "text-light-muted dark:text-[#8E8E8E]"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${user.isOnline ? "bg-[#1CD14F]" : "bg-[#8E8E8E]"}`} />
              {user.statusText || (user.isOnline ? "Active now" : "Offline")}
            </p>
          </div>

          <div className="my-4 p-3.5 rounded-xl bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#262626]">
            <p className="text-xs text-light-main dark:text-[#F5F5F5] leading-relaxed">
              {user.bio || "Hey there! Connected on MurMur."}
            </p>
          </div>

          <div className="space-y-1 text-xs divide-y divide-light-border/60 dark:divide-[#262626]">
            {user.location && (
              <div className="flex items-center justify-between py-2.5 text-light-muted dark:text-[#A8A8A8]">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0095F6]" /> Location
                </span>
                <span className="font-semibold text-light-main dark:text-white">
                  {user.location}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between py-2.5 text-light-muted dark:text-[#A8A8A8]">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#0095F6]" /> Mutual Friends
              </span>
              <span className="font-semibold text-light-main dark:text-white">
                {user.mutualFriends ?? 0} mutual
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5 text-light-muted dark:text-[#A8A8A8]">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#0095F6]" /> Member Since
              </span>
              <span className="font-semibold text-light-main dark:text-white">
                {user.joinedDate || "Recently"}
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5 text-light-muted dark:text-[#A8A8A8]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1CD14F]" /> Messaging
              </span>
              <span className="font-semibold text-[#1CD14F]">
                Private &amp; Instant
              </span>
            </div>
          </div>

          <div className="pt-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-light-received dark:bg-[#262626] hover:bg-neutral-200 dark:hover:bg-[#363636] text-xs font-semibold text-light-main dark:text-white transition-colors"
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
