// client/src/components/FriendActionButton.jsx
import React, { useState } from "react";
import { UserPlus, UserCheck, Clock, X, Check, Users } from "lucide-react";
import { useChat } from "../context/ChatContext";

const FriendActionButton = ({ user, className = "", onActionComplete = () => {} }) => {
  const {
    getFriendshipStatus,
    sendFriendRequest,
    cancelFriendRequest,
    acceptFriendRequest
  } = useChat();

  const [isHovered, setIsHovered] = useState(false);

  if (!user || !user.id) return null;

  const status = getFriendshipStatus(user.id);

  if (status === "self") return null;

  // 1. None: User can click "Add Friend"
  if (status === "none") {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          sendFriendRequest(user);
          onActionComplete("sent");
        }}
        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all transform active:scale-95 ${className}`}
      >
        <UserPlus className="w-3.5 h-3.5" />
        <span>Add Friend</span>
      </button>
    );
  }

  // 2. Sent: User sent a request, can view "Request Sent" or hover to "Cancel"
  if (status === "sent") {
    return (
      <button
        type="button"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={(e) => {
          e.stopPropagation();
          cancelFriendRequest(user.id);
          onActionComplete("cancelled");
        }}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
          isHovered
            ? "border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400"
            : "border-primary/40 bg-primary/10 text-primary dark:text-secondary"
        } ${className}`}
        title="Click to cancel pending request"
      >
        {isHovered ? (
          <>
            <X className="w-3.5 h-3.5" />
            <span>Cancel Request</span>
          </>
        ) : (
          <>
            <Clock className="w-3.5 h-3.5" />
            <span>Request Sent</span>
          </>
        )}
      </button>
    );
  }

  // 3. Received: User has a pending request from this person
  if (status === "received") {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          acceptFriendRequest(user.id);
          onActionComplete("accepted");
        }}
        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-soft transition-all transform active:scale-95 ${className}`}
      >
        <Check className="w-3.5 h-3.5 stroke-[3]" />
        <span>Accept Request</span>
      </button>
    );
  }

  // 4. Friends: Already connected
  if (status === "friends") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/15 dark:bg-primary/25 text-primary dark:text-secondary text-xs font-bold select-none ${className}`}
      >
        <UserCheck className="w-3.5 h-3.5" />
        <span>Friends</span>
      </span>
    );
  }

  return null;
};

export default FriendActionButton;
