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

  useEffect(() => {
    loadFriends();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [activeTab, setActiveTab] = useState("incoming");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [pendingIds, setPendingIds] = useState(new Set());

  const withPending = (id, fn) => async () => {
    setPendingIds((prev) => new Set(prev).add(id));
    await fn();
    setPendingIds((prev) => { const s = new Set(prev); s.delete(id); return s; });
  };

  const handleAccept = (req) => withPending(req.id, async () => {
    await acceptFriendRequest(req.id);
    setFeedbackMessage(`You and ${req.displayName} are now friends!`);
    setTimeout(() => setFeedbackMessage(""), 3000);
  })();

  const handleReject = (req) => withPending(req.id, async () => {
    await rejectFriendRequest(req.id);
    setFeedbackMessage("Request removed.");
    setTimeout(() => setFeedbackMessage(""), 3000);
  })();

  const handleCancel = (req) => withPending(req.id, async () => {
    await cancelFriendRequest(req.id);
    setFeedbackMessage("Request cancelled.");
    setTimeout(() => setFeedbackMessage(""), 3000);
  })();

  return (
    <div className="min-h-full bg-light-bg dark:bg-black text-light-main dark:text-white">
      {feedbackMessage && (
        <div className="fixed top-6 right-6 z-50 px-4 py-3 rounded-xl bg-[#262626] border border-[#363636] text-white shadow-soft-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-3 duration-200">
          <Sparkles className="w-4 h-4 text-[#0095F6]" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      <div
        className="max-w-3xl mx-auto px-4 md:px-8 py-5 space-y-5"
        style={{ paddingTop: "max(16px, env(safe-area-inset-top, 16px))" }}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Activity</h1>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8]">
              Follow &amp; friend requests
            </p>
          </div>

          <div className="flex gap-1.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("incoming")}
              className={`px-3.5 py-1.5 rounded-full transition-colors ${
                activeTab === "incoming"
                  ? "bg-light-main dark:bg-white text-light-surface dark:text-black font-bold"
                  : "bg-light-received dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8]"
              }`}
            >
              Requests ({friendRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("sent")}
              className={`px-3.5 py-1.5 rounded-full transition-colors ${
                activeTab === "sent"
                  ? "bg-light-main dark:bg-white text-light-surface dark:text-black font-bold"
                  : "bg-light-received dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8]"
              }`}
            >
              Sent ({sentRequests.length})
            </button>
          </div>
        </div>

        {friendsLoading && friendRequests.length === 0 && sentRequests.length === 0 && (
          <div className="flex items-center justify-center py-12 gap-2 text-light-muted dark:text-[#A8A8A8]">
            <Loader2 className="w-5 h-5 animate-spin text-[#0095F6]" />
            <span className="text-sm">Loading…</span>
          </div>
        )}

        {activeTab === "incoming" && (
          <div className="space-y-2">
            {friendRequests.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626] space-y-2.5">
                <div className="w-12 h-12 rounded-full border border-light-border dark:border-[#363636] flex items-center justify-center mx-auto">
                  <UserPlus className="w-5 h-5 text-light-muted dark:text-[#A8A8A8]" />
                </div>
                <h3 className="text-sm font-bold">No Pending Requests</h3>
                <p className="text-xs text-light-muted dark:text-[#A8A8A8] max-w-xs mx-auto">
                  When someone wants to connect with you on MurMur, their request will show here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-light-border/50 dark:divide-[#262626]/70">
                {friendRequests.map((req) => (
                  <div
                    key={req.id}
                    className="py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <Avatar src={req.avatar} alt={req.displayName} size={50} hasRing />
                      <div>
                        <h4 className="text-sm font-semibold">{req.displayName}</h4>
                        <p className="text-xs text-light-muted dark:text-[#A8A8A8]">
                          @{req.username} · {req.mutualFriends} mutual
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => handleAccept(req)}
                        disabled={pendingIds.has(req.id)}
                        className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-all active:scale-95 disabled:opacity-60 min-h-[34px]"
                      >
                        {pendingIds.has(req.id) ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        <span>Confirm</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReject(req)}
                        disabled={pendingIds.has(req.id)}
                        className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-light-received dark:bg-[#262626] hover:bg-neutral-200 dark:hover:bg-[#363636] text-xs font-semibold transition-colors disabled:opacity-60 min-h-[34px]"
                      >
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "sent" && (
          <div className="space-y-2">
            {sentRequests.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626] space-y-2.5">
                <div className="w-12 h-12 rounded-full border border-light-border dark:border-[#363636] flex items-center justify-center mx-auto">
                  <Send className="w-5 h-5 text-light-muted dark:text-[#A8A8A8]" />
                </div>
                <h3 className="text-sm font-bold">No Sent Requests</h3>
                <p className="text-xs text-light-muted dark:text-[#A8A8A8] max-w-xs mx-auto">
                  Requests you send to others appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-light-border/50 dark:divide-[#262626]/70">
                {sentRequests.map((req) => (
                  <div
                    key={req.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <Avatar src={req.avatar} alt={req.displayName} size={48} />
                      <div>
                        <h4 className="text-sm font-semibold">{req.displayName}</h4>
                        <p className="text-xs text-light-muted dark:text-[#A8A8A8]">@{req.username}</p>
                        <p className="text-[11px] text-light-muted dark:text-[#8E8E8E] flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" /> Sent {req.sentTime}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCancel(req)}
                      disabled={pendingIds.has(req.id)}
                      className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-light-received dark:bg-[#262626] hover:text-[#FF3040] text-xs font-semibold transition-colors disabled:opacity-60 min-h-[34px]"
                    >
                      {pendingIds.has(req.id) ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FriendRequests;
