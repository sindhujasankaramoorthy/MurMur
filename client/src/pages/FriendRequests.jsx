// client/src/pages/FriendRequests.jsx
import React, { useState, useEffect } from "react";
import { Check, X, UserPlus, Sparkles, Clock, Loader2, Send } from "lucide-react";
import Avatar from "../components/Avatar";
import { useChat } from "../context/ChatContext";

const FriendRequests = () => {
  const {
    friendRequests, sentRequests, friendsLoading,
    loadFriends,
    acceptFriendRequest, rejectFriendRequest, cancelFriendRequest
  } = useChat();

  // Always fetch fresh data when this page opens
  useEffect(() => {
    loadFriends();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [activeTab, setActiveTab] = useState("incoming"); // 'incoming' | 'sent'
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [pendingIds, setPendingIds] = useState(new Set());

  const withPending = (id, fn) => async () => {
    setPendingIds((prev) => new Set(prev).add(id));
    await fn();
    setPendingIds((prev) => { const s = new Set(prev); s.delete(id); return s; });
  };

  const handleAccept = (req) => withPending(req.id, async () => {
    await acceptFriendRequest(req.id);
    setFeedbackMessage(`Accepted friend request from ${req.displayName}!`);
    setTimeout(() => setFeedbackMessage(""), 3000);
  })();

  const handleReject = (req) => withPending(req.id, async () => {
    await rejectFriendRequest(req.id);
    setFeedbackMessage("Declined friend request.");
    setTimeout(() => setFeedbackMessage(""), 3000);
  })();

  const handleCancel = (req) => withPending(req.id, async () => {
    await cancelFriendRequest(req.id);
    setFeedbackMessage("Friend request cancelled.");
    setTimeout(() => setFeedbackMessage(""), 3000);
  })();

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Toast Feedback */}
      {feedbackMessage && (
        <div className="fixed top-6 right-6 z-50 p-4 rounded-2xl bg-primary text-white shadow-soft-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-3 duration-200">
          <Sparkles className="w-4 h-4 text-secondary" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-light-main dark:text-dark-main">
            Friend Requests
          </h1>
          <p className="text-xs md:text-sm text-light-muted dark:text-dark-muted mt-1">
            Manage incoming connections and sent invites
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex gap-1.5 p-1 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl shadow-soft-sm text-xs font-semibold self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("incoming")}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === "incoming"
                ? "bg-primary text-white shadow-soft"
                : "text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main"
            }`}
          >
            Incoming ({friendRequests.length})
          </button>
          <button
            onClick={() => setActiveTab("sent")}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === "sent"
                ? "bg-primary text-white shadow-soft"
                : "text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main"
            }`}
          >
            Sent ({sentRequests.length})
          </button>
        </div>
      </div>

      {/* Loading */}
      {friendsLoading && (
        <div className="flex items-center justify-center py-12 gap-2 text-light-muted dark:text-dark-muted">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span className="text-sm">Loading…</span>
        </div>
      )}

      {/* Incoming Requests Tab */}
      {!friendsLoading && activeTab === "incoming" && (
        <div className="space-y-4">
          {friendRequests.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-secondary/30 text-primary flex items-center justify-center mx-auto">
                <UserPlus className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-light-main dark:text-dark-main">
                No Pending Friend Requests
              </h3>
              <p className="text-xs text-light-muted dark:text-dark-muted max-w-sm mx-auto">
                You're all caught up! When other MurMur members send you a friend request, they'll show up right here.
              </p>
            </div>
          ) : (
            friendRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 md:p-5 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <Avatar src={req.avatar} alt={req.displayName} size={54} />
                  <div>
                    <h4 className="text-sm md:text-base font-bold text-light-main dark:text-dark-main">
                      {req.displayName}
                    </h4>
                    <p className="text-xs text-light-muted dark:text-dark-muted">
                      @{req.username} • {req.mutualFriends} mutual friends
                    </p>
                    <p className="text-xs text-light-muted/80 dark:text-dark-muted/80 mt-1 italic">
                      "{req.bio}"
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 self-end sm:self-auto w-full sm:w-auto">
                  <button
                    onClick={() => handleAccept(req)}
                    disabled={pendingIds.has(req.id)}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all transform active:scale-95 disabled:opacity-60"
                  >
                    {pendingIds.has(req.id)
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <Check className="w-4 h-4 stroke-[3]" />}
                    <span>Accept</span>
                  </button>

                  <button
                    onClick={() => handleReject(req)}
                    disabled={pendingIds.has(req.id)}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-light-border dark:border-dark-border text-light-muted hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold transition-colors disabled:opacity-60"
                  >
                    <X className="w-4 h-4" />
                    <span>Decline</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Sent Requests Tab */}
      {!friendsLoading && activeTab === "sent" && (
        <div className="space-y-4">
          {sentRequests.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-secondary/30 text-primary flex items-center justify-center mx-auto">
                <Send className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-light-main dark:text-dark-main">
                No Sent Requests
              </h3>
              <p className="text-xs text-light-muted dark:text-dark-muted max-w-sm mx-auto">
                You haven't sent any friend requests yet. Discover people and start connecting!
              </p>
            </div>
          ) : (
            sentRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 md:p-5 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <Avatar src={req.avatar} alt={req.displayName} size={52} />
                  <div>
                    <h4 className="text-sm font-bold text-light-main dark:text-dark-main">
                      {req.displayName}
                    </h4>
                    <p className="text-xs text-light-muted dark:text-dark-muted">
                      @{req.username}
                    </p>
                    <p className="text-xs text-light-muted/80 dark:text-dark-muted/80 flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3" /> Sent {req.sentTime}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleCancel(req)}
                  disabled={pendingIds.has(req.id)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-light-border dark:border-dark-border text-light-muted hover:text-rose-500 hover:border-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  {pendingIds.has(req.id)
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <X className="w-3.5 h-3.5" />}
                  Cancel
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default FriendRequests;
