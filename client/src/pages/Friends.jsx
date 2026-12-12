// client/src/pages/Friends.jsx
import React, { useState } from "react";
import { Search, MessageCircle, UserX, Users, Loader2 } from "lucide-react";
import Avatar from "../components/Avatar";
import { useChat } from "../context/ChatContext";
import { useNavigate } from "react-router-dom";

const Friends = () => {
  const { friends, friendsLoading, startChatWithUser, removeFriend } = useChat();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const navigate = useNavigate();

  const filtered = friends.filter((f) => {
    const matchesSearch =
      f.displayName.toLowerCase().includes(search.toLowerCase()) ||
      f.username.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (activeTab === "online") return f.isOnline;
    return true;
  });

  const handleStartMessage = async (friend) => {
    const convId = await startChatWithUser(friend);
    if (convId) {
      navigate(`/dashboard/chat/${convId}`, { state: { hasInboxBelow: true } });
    } else {
      navigate("/dashboard");
    }
  };

  return (
    <div className="min-h-full bg-light-bg dark:bg-black text-light-main dark:text-white">
      <div
        className="max-w-3xl mx-auto px-4 md:px-8 py-5 space-y-4"
        style={{ paddingTop: "max(16px, env(safe-area-inset-top, 16px))" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Friends</h1>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8]">
              {friends.length} {friends.length === 1 ? "friend" : "friends"}
            </p>
          </div>

          <div className="flex gap-1.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-3.5 py-1.5 rounded-full transition-colors ${
                activeTab === "all"
                  ? "bg-light-main dark:bg-white text-light-surface dark:text-black font-bold"
                  : "bg-light-received dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8]"
              }`}
            >
              All ({friends.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("online")}
              className={`px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1.5 ${
                activeTab === "online"
                  ? "bg-light-main dark:bg-white text-light-surface dark:text-black font-bold"
                  : "bg-light-received dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8]"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#1CD14F] inline-block" />
              Active ({friends.filter((f) => f.isOnline).length})
            </button>
          </div>
        </div>

        {/* Search Pill */}
        <div className="relative">
          <Search className="w-4 h-4 text-light-muted dark:text-[#8E8E8E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-light-received dark:bg-[#262626] text-base md:text-sm text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none"
          />
        </div>

        {/* Friends List (Instagram Followers list style) */}
        {friendsLoading && friends.length === 0 ? (
          <div className="flex items-center justify-center py-16 gap-2 text-light-muted dark:text-[#A8A8A8]">
            <Loader2 className="w-5 h-5 animate-spin text-[#0095F6]" />
            <span className="text-sm">Loading friends…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626] space-y-2">
            <Users className="w-9 h-9 mx-auto text-light-muted/40 dark:text-[#A8A8A8]/40 mb-2" />
            <p className="text-sm font-semibold">
              {friends.length === 0 ? "No friends yet" : "No friends match your search"}
            </p>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8]">
              {friends.length === 0
                ? "Use Search to find and add people on MurMur."
                : "Try another name or filter."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-light-border/50 dark:divide-[#262626]/70">
            {filtered.map((friend) => (
              <div
                key={friend.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={friend.avatar}
                    alt={friend.displayName}
                    size={48}
                    isOnline={friend.isOnline}
                    showStatus={friend.isOnline}
                    hasRing={friend.isOnline}
                  />
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold truncate">
                      {friend.displayName}
                    </h4>
                    <p className="text-xs text-light-muted dark:text-[#A8A8A8] truncate">
                      @{friend.username}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartMessage(friend)}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-all active:scale-95 min-h-[34px]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Message</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => removeFriend(friend.id)}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-light-received dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8] hover:text-[#FF3040] transition-colors"
                    title="Remove Friend"
                    aria-label="Remove Friend"
                  >
                    <UserX className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Friends;
