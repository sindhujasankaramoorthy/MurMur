// client/src/pages/Discover.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Search, X, Sparkles, Clock, Trash2,
  UserPlus, UserCheck, Loader2, Users, Check, ScanLine
} from "lucide-react";
import Avatar from "../components/Avatar";
import UserProfileModal from "../components/UserProfileModal";
import QRScannerModal from "../components/QRScannerModal";
import { useChat } from "../context/ChatContext";
import api from "../api/client";
import { useBackClose } from "../hooks/useBackClose";

const Discover = () => {
  const { getFriendshipStatus, sendFriendRequest, loadFriends } = useChat();

  const [searchQuery, setSearchQuery]       = useState("");
  const [users, setUsers]                   = useState([]);
  const [loading, setLoading]               = useState(false);
  const [page, setPage]                     = useState(1);
  const [hasMore, setHasMore]               = useState(true);
  const [selectedUser, setSelectedUser]     = useState(null);
  const [showQRScanner, setShowQRScanner]   = useState(false);
  const [pendingActions, setPendingActions] = useState({});

  useBackClose(Boolean(selectedUser), () => setSelectedUser(null));
  useBackClose(showQRScanner, () => setShowQRScanner(false));

  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem("murmur-recent-users");
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const debounceRef = useRef(null);

  const fetchUsers = useCallback(async (q, pg, replace = false) => {
    setLoading(true);
    try {
      const data = await api.get(
        `/users?q=${encodeURIComponent(q)}&page=${pg}&limit=18`
      );
      setUsers((prev) => replace ? (data.users || []) : [...prev, ...(data.users || [])]);
      setHasMore(data.hasMore || false);
      setPage(pg);
    } catch (err) {
      console.error("Discover fetch:", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchUsers(searchQuery, 1, true);
    }, searchQuery ? 350 : 0);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery, fetchUsers]);

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setRecentSearches((prev) => {
      const updated = [user, ...prev.filter((u) => u.id !== user.id)].slice(0, 8);
      try { localStorage.setItem("murmur-recent-users", JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
    try { localStorage.removeItem("murmur-recent-users"); } catch {}
  };

  const handleAddFriend = async (e, user) => {
    e.stopPropagation();
    setPendingActions((prev) => ({ ...prev, [user.id]: "sending" }));
    const result = await sendFriendRequest(user);
    if (result.success) {
      setPendingActions((prev) => ({ ...prev, [user.id]: "sent" }));
      setUsers((prev) =>
        prev.map((u) => u.id === user.id ? { ...u, friendshipStatus: "sent" } : u)
      );
      await loadFriends();
    } else {
      setPendingActions((prev) => ({ ...prev, [user.id]: "error" }));
      setTimeout(() => setPendingActions((prev) => { const n = { ...prev }; delete n[user.id]; return n; }), 2500);
    }
  };

  const renderFriendButton = (user) => {
    const status  = pendingActions[user.id] ? "pending" : (user.friendshipStatus || getFriendshipStatus(user.id));
    const sending = pendingActions[user.id] === "sending";

    if (status === "self") return null;
    if (status === "friends") {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-light-received dark:bg-[#262626] text-xs font-semibold text-light-main dark:text-white">
          <UserCheck className="w-3.5 h-3.5 text-[#1CD14F]" /> Friends
        </span>
      );
    }
    if (status === "sent" || pendingActions[user.id] === "sent") {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-light-received dark:bg-[#262626] text-xs font-semibold text-light-muted dark:text-[#A8A8A8]">
          <Check className="w-3.5 h-3.5" /> Requested
        </span>
      );
    }
    if (status === "received") {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0095F6]/15 text-xs font-semibold text-[#0095F6]">
          <UserPlus className="w-3.5 h-3.5" /> Respond
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={(e) => handleAddFriend(e, user)}
        disabled={sending}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold disabled:opacity-50 transition-colors"
      >
        {sending
          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
          : <UserPlus className="w-3.5 h-3.5" />
        }
        Follow
      </button>
    );
  };

  return (
    <div className="min-h-full bg-light-bg dark:bg-black text-light-main dark:text-white">
      {showQRScanner && <QRScannerModal onClose={() => setShowQRScanner(false)} />}

      <div
        className="max-w-4xl mx-auto px-4 md:px-8 py-5 space-y-6"
        style={{ paddingTop: "max(16px, env(safe-area-inset-top, 16px))" }}
      >
        {/* Header + QR Scan */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Discover</h1>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8]">
              Find people on MurMur
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowQRScanner(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-light-received dark:bg-[#262626] hover:bg-neutral-200 dark:hover:bg-[#363636] text-xs font-semibold transition-colors flex-shrink-0"
          >
            <ScanLine className="w-4 h-4 text-[#0095F6]" /> Scan QR
          </button>
        </div>

        {/* Instagram Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-light-muted dark:text-[#8E8E8E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-light-received dark:bg-[#262626] text-base md:text-sm text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-light-muted dark:text-[#8E8E8E] p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Recently Viewed */}
        {!searchQuery && recentSearches.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-light-muted dark:text-[#A8A8A8] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Recent
              </h3>
              <button
                type="button"
                onClick={handleClearRecent}
                className="text-xs text-[#0095F6] font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Clear all
              </button>
            </div>
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
              {recentSearches.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleSelectUser(user)}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0 w-16 group"
                >
                  <Avatar src={user.avatar} alt={user.displayName} size={56} isOnline={user.isOnline} showStatus hasRing={user.isOnline} />
                  <p className="text-[11px] font-medium truncate w-full text-center group-hover:text-[#0095F6]">
                    {user.username}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Suggested People */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#E1306C]" />
            <span>
              {searchQuery
                ? `Results for "${searchQuery}"${users.length > 0 ? ` (${users.length})` : ""}`
                : "Suggested for you"}
            </span>
          </h2>

          {loading && users.length === 0 ? (
            <div className="flex items-center justify-center py-16 gap-2 text-light-muted dark:text-[#A8A8A8]">
              <Loader2 className="w-5 h-5 animate-spin text-[#0095F6]" />
              <span className="text-sm">Searching…</span>
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626] space-y-2">
              <Users className="w-9 h-9 mx-auto text-light-muted/40 dark:text-[#A8A8A8]/40 mb-2" />
              <p className="text-sm font-semibold">No accounts found</p>
              <p className="text-xs text-light-muted dark:text-[#A8A8A8]">
                {searchQuery ? `No results for "${searchQuery}".` : "Be the first to explore!"}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {users.map((user) => (
                  <div
                    key={user.id}
                    onClick={() => handleSelectUser(user)}
                    className="p-4 rounded-2xl bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626] hover:border-neutral-400 dark:hover:border-[#363636] transition-all cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={user.avatar} alt={user.displayName} size={48} isOnline={user.isOnline} showStatus hasRing={user.isOnline} />
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold truncate">
                          {user.displayName}
                        </h4>
                        <p className="text-xs text-light-muted dark:text-[#A8A8A8] truncate">@{user.username}</p>
                        {user.bio && (
                          <p className="text-[11px] text-light-muted dark:text-[#8E8E8E] truncate mt-0.5">
                            {user.bio}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex-shrink-0">{renderFriendButton(user)}</div>
                  </div>
                ))}
              </div>

              {hasMore && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => fetchUsers(searchQuery, page + 1)}
                    disabled={loading}
                    className="px-6 py-2 rounded-xl bg-light-received dark:bg-[#262626] text-xs font-semibold hover:opacity-80 transition-opacity disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> : null}
                    Load more
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <UserProfileModal
        user={selectedUser}
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        onFriendAction={(userId, newStatus) => {
          setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, friendshipStatus: newStatus } : u));
          setRecentSearches((prev) => prev.map((u) => u.id === userId ? { ...u, friendshipStatus: newStatus } : u));
        }}
      />
    </div>
  );
};

export default Discover;
