// client/src/pages/Friends.jsx
import React, { useState } from "react";
import { Search, MessageSquare, UserX, Users, Loader2 } from "lucide-react";
import Avatar from "../components/Avatar";
import PullToRefresh from "../components/PullToRefresh";
import { useChat } from "../context/ChatContext";
import { useNavigate } from "react-router-dom";

const Friends = () => {
  const { friends, friendsLoading, loadFriends, startChatWithUser, removeFriend } = useChat();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // 'all' | 'online'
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
    navigate(convId ? `/dashboard/chat/${convId}` : "/dashboard", {
      state: { hasInboxBelow: true }
    });
  };

  return (
    <PullToRefresh onRefresh={loadFriends} className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-light-main dark:text-dark-main">
            Friends
          </h1>
          <p className="text-xs md:text-sm text-light-muted dark:text-dark-muted mt-1">
            Stay in touch with your circle ({friends.length} friends total)
          </p>
        </div>

        {/* Tab Filter */}
        <div className="flex gap-1.5 p-1 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl shadow-soft-sm text-xs font-semibold self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === "all"
                ? "bg-primary text-white shadow-soft"
                : "text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main"
            }`}
          >
            All Friends ({friends.length})
          </button>
          <button
            onClick={() => setActiveTab("online")}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === "online"
                ? "bg-primary text-white shadow-soft"
                : "text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span>Active Now ({friends.filter((f) => f.isOnline).length})</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search friends or @username…"
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-base md:text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40 shadow-soft-sm transition-all"
        />
      </div>

      {/* Friends Cards Grid */}
      {friendsLoading ? (
        <div className="flex items-center justify-center py-16 gap-3 text-light-muted dark:text-dark-muted">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-sm">Loading friends…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-2">
          <Users className="w-10 h-10 mx-auto text-light-muted/40 dark:text-dark-muted/40 mb-2" />
          <p className="text-sm font-semibold text-light-main dark:text-dark-main">
            {friends.length === 0 ? "No friends yet" : "No friends match your search"}
          </p>
          <p className="text-xs text-light-muted dark:text-dark-muted">
            {friends.length === 0
              ? "Head to Discover to find and add friends!"
              : "Try searching for another username or reset your filter."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((friend) => (
            <div
              key={friend.id}
              className="p-4 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft hover:shadow-soft-md transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar
                  src={friend.avatar}
                  alt={friend.displayName}
                  size={52}
                  isOnline={friend.isOnline}
                  showStatus={true}
                />
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-light-main dark:text-dark-main truncate group-hover:text-primary transition-colors">
                    {friend.displayName}
                  </h4>
                  <p className="text-xs text-light-muted dark:text-dark-muted truncate">
                    @{friend.username}
                  </p>
                  <p className="text-[11px] text-light-muted/80 dark:text-dark-muted/80 truncate mt-0.5">
                    {friend.bio || "No status bio"}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  onClick={() => handleStartMessage(friend)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-soft transition-all transform active:scale-95"
                  title="Message"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Message</span>
                </button>

                <button
                  onClick={() => removeFriend(friend.id)}
                  className="p-2 rounded-xl text-light-muted hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  title="Remove Friend"
                >
                  <UserX className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </PullToRefresh>
  );
};

export default Friends;
