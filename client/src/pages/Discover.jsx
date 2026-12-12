// client/src/pages/Discover.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Search, X, Sparkles, Compass, ArrowRight, Clock, Trash2,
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

  const [searchQuery, setSearchQuery]           = useState("");
  const [users, setUsers]                       = useState([]);
  const [loading, setLoading]                   = useState(false);
  const [page, setPage]                         = useState(1);
  const [hasMore, setHasMore]                   = useState(true);
  const [selectedUser, setSelectedUser]         = useState(null);
  const [showQRScanner, setShowQRScanner]       = useState(false);
  const [pendingActions, setPendingActions]     = useState({}); // userId → 'sending'|'sent'|'error'

  useBackClose(Boolean(selectedUser), () => setSelectedUser(null));
  useBackClose(showQRScanner, () => setShowQRScanner(false));

  // Recently searched: store normalized user objects in localStorage
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem("murmur-recent-users");
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const debounceRef = useRef(null);

  // ── Fetch users ──────────────────────────────────────────────────────────────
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

  // Initial load & when search changes
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchUsers(searchQuery, 1, true);
    }, searchQuery ? 350 : 0);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery, fetchUsers]);

  // ── Handle user card click ───────────────────────────────────────────────────
  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setRecentSearches((prev) => {
      const updated = [user, ...prev.filter((u) => u.id !== user.id)].slice(0, 6);
      try { localStorage.setItem("murmur-recent-users", JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
    try { localStorage.removeItem("murmur-recent-users"); } catch {}
  };

  // ── Add Friend action ────────────────────────────────────────────────────────
  const handleAddFriend = async (e, user) => {
    e.stopPropagation();
    setPendingActions((prev) => ({ ...prev, [user.id]: "sending" }));
    const result = await sendFriendRequest(user);
    if (result.success) {
      setPendingActions((prev) => ({ ...prev, [user.id]: "sent" }));
      // Update local list to reflect new status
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
        <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
          <UserCheck className="w-3.5 h-3.5" /> Friends
        </span>
      );
    }
    if (status === "sent" || pendingActions[user.id] === "sent") {
      return (
        <span className="flex items-center gap-1 text-[11px] font-semibold text-light-muted dark:text-dark-muted">
          <Check className="w-3.5 h-3.5" /> Sent
        </span>
      );
    }
    if (status === "received") {
      return (
        <span className="flex items-center gap-1 text-[11px] font-semibold text-primary">
          <UserPlus className="w-3.5 h-3.5" /> Respond
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={(e) => handleAddFriend(e, user)}
        disabled={sending}
        className="flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary-hover disabled:opacity-50 transition-colors"
      >
        {sending
          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
          : <UserPlus className="w-3.5 h-3.5" />
        }
        Add Friend
      </button>
    );
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-8">
      {/* QR Scanner Modal */}
      {showQRScanner && <QRScannerModal onClose={() => setShowQRScanner(false)} />}

      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Compass className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-light-main dark:text-dark-main">
              Discover People
            </h1>
          </div>
          <button
            onClick={() => setShowQRScanner(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-primary/10 dark:bg-primary/20 hover:bg-primary/20 dark:hover:bg-primary/30 border border-primary/20 text-xs font-bold text-primary transition-colors flex-shrink-0"
          >
            <ScanLine className="w-4 h-4" /> Scan QR
          </button>
        </div>
        <p className="text-xs md:text-sm text-light-muted dark:text-dark-muted">
          Find and connect with other MurMur members
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search people by name or @username…"
          className="w-full pl-11 pr-10 py-3.5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-base md:text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40 shadow-soft transition-all"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery("")} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-light-muted hover:text-light-main p-1">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Recently Viewed */}
      {!searchQuery && recentSearches.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" /> Recently Viewed
            </h3>
            <button onClick={handleClearRecent} className="text-xs text-light-muted hover:text-rose-500 font-semibold flex items-center gap-1">
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {recentSearches.map((user) => (
              <button
                key={user.id}
                onClick={() => handleSelectUser(user)}
                className="flex items-center gap-2.5 p-2 pr-3 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft-sm hover:shadow-soft cursor-pointer group transition-all"
              >
                <Avatar src={user.avatar} alt={user.displayName} size={30} isOnline={user.isOnline} showStatus />
                <div className="text-left">
                  <p className="text-xs font-bold text-light-main dark:text-dark-main group-hover:text-primary transition-colors leading-tight">
                    {user.displayName}
                  </p>
                  <p className="text-[10px] text-light-muted dark:text-dark-muted">@{user.username}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Users Grid */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-primary" />
          <span>
            {searchQuery
              ? `Results for "${searchQuery}"${users.length > 0 ? ` (${users.length})` : ""}`
              : "People on MurMur"}
          </span>
        </h2>

        {loading && users.length === 0 ? (
          <div className="flex items-center justify-center py-16 gap-3 text-light-muted dark:text-dark-muted">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-sm">Searching…</span>
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-2">
            <Users className="w-10 h-10 mx-auto text-light-muted/40 dark:text-dark-muted/40 mb-2" />
            <p className="text-sm font-bold text-light-main dark:text-dark-main">No people found</p>
            <p className="text-xs text-light-muted dark:text-dark-muted">
              {searchQuery ? `No results for "${searchQuery}". Try a different search.` : "Be the first to explore!"}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {users.map((user) => (
                <div
                  key={user.id}
                  onClick={() => handleSelectUser(user)}
                  className="p-5 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft hover:shadow-soft-md hover:border-primary/40 transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={user.avatar} alt={user.displayName} size={52} isOnline={user.isOnline} showStatus />
                        <div>
                          <h4 className="text-sm font-bold text-light-main dark:text-dark-main group-hover:text-primary transition-colors leading-tight">
                            {user.displayName}
                          </h4>
                          <p className="text-xs text-light-muted dark:text-dark-muted">@{user.username}</p>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-light-main/80 dark:text-dark-main/80 line-clamp-2 leading-relaxed mb-4">
                      {user.bio || "No status bio available"}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-light-border/60 dark:border-dark-border/60 flex items-center justify-between text-xs">
                    <span>{renderFriendButton(user)}</span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleSelectUser(user); }}
                      className="flex items-center gap-1 font-bold text-primary hover:underline"
                    >
                      View Profile <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {hasMore && (
              <div className="text-center pt-2">
                <button
                  onClick={() => fetchUsers(searchQuery, page + 1)}
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-sm font-semibold text-light-muted hover:text-primary hover:border-primary/50 shadow-soft-sm transition-all disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> : null}
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Profile Modal */}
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
