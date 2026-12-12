// client/src/components/ConversationList.jsx
import React, { useState } from "react";
import {
  Search, Pin, Image as ImageIcon, Mic, FileText, X,
  Edit, Loader2, UserRound, Phone, Check, CheckCheck, PhoneCall, Bell
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Avatar from "./Avatar";
import { useChat } from "../context/ChatContext";
import { useNotifications } from "../context/NotificationContext";
import NotificationPanel from "./NotificationPanel";

const ConversationList = ({ onSelectChat }) => {
  const {
    conversations,
    activeConversationId,
    selectConversation,
    friends,
    typingIndicators,
    startChatWithUser,
    conversationsLoading,
    currentUser,
    updateProfile
  } = useChat();
  const { unreadCount: notifUnread } = useNotifications();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showMobileNotifs, setShowMobileNotifs] = useState(false);

  // Instagram Note quick editor
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(() => {
    try { return localStorage.getItem("murmur-user-note") || ""; }
    catch { return ""; }
  });

  // New-message friend search
  const [showNewChat, setShowNewChat] = useState(false);
  const [userQuery, setUserQuery] = useState("");

  const friendResults = userQuery.trim()
    ? friends.filter((f) =>
        f.displayName.toLowerCase().includes(userQuery.toLowerCase()) ||
        f.username.toLowerCase().includes(userQuery.toLowerCase())
      )
    : friends;

  const handleSelectNewUser = async (friend) => {
    setShowNewChat(false);
    setUserQuery("");
    const convId = await startChatWithUser(friend);
    if (convId && onSelectChat) onSelectChat(convId);
  };

  const closeNewChat = () => {
    setShowNewChat(false);
    setUserQuery("");
  };

  const saveNote = (e) => {
    e.preventDefault();
    const cleaned = noteDraft.trim().slice(0, 60);
    setNoteDraft(cleaned);
    try { localStorage.setItem("murmur-user-note", cleaned); } catch {}
    updateProfile({ statusMessage: cleaned || "Available to chat" });
    setEditingNote(false);
  };

  const conversationItems = conversations
    .map((conv) => {
      const friend = conv.participant || friends.find((f) => f.id === conv.participantId);
      if (!friend) return null;
      const lastMsg = conv.lastMessage || (conv.messages && conv.messages[conv.messages.length - 1]);
      return { ...conv, friend, lastMessage: lastMsg };
    })
    .filter(Boolean);

  const sorted = [...conversationItems].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return (b.updatedAtMs || 0) - (a.updatedAtMs || 0);
  });

  const filtered = sorted.filter((item) => {
    const matchesSearch =
      item.friend.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.friend.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.lastMessage?.text && item.lastMessage.text.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesSearch) return false;
    if (activeTab === "unread") return item.unreadCount > 0;
    if (activeTab === "pinned") return item.pinned;
    return true;
  });

  const trayFriends = [
    ...friends.filter((f) => f.isOnline),
    ...friends.filter((f) => !f.isOnline)
  ].slice(0, 14);

  const unreadCount = conversationItems.filter((i) => i.unreadCount > 0).length;

  const MessageTick = ({ status }) => {
    if (status === "seen") return <CheckCheck className="w-3.5 h-3.5 text-[#0095F6] flex-shrink-0" />;
    if (status === "delivered") return <CheckCheck className="w-3.5 h-3.5 text-light-muted dark:text-[#A8A8A8] flex-shrink-0" />;
    return <Check className="w-3.5 h-3.5 text-light-muted dark:text-[#A8A8A8] flex-shrink-0" />;
  };

  const renderMessagePreview = (msg, convId, hasUnread) => {
    if (typingIndicators[convId]) {
      return (
        <span className="text-[#0095F6] font-semibold animate-pulse text-xs">
          typing…
        </span>
      );
    }
    if (!msg) return <span className="text-light-muted dark:text-[#A8A8A8]">Say hi!</span>;

    const isMine = msg.senderId && msg.senderId === currentUser?.id;

    let content;
    if (msg.type === "image") {
      content = <span className="flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5 flex-shrink-0" /> Sent a photo</span>;
    } else if (msg.type === "voice") {
      content = <span className="flex items-center gap-1"><Mic className="w-3.5 h-3.5 flex-shrink-0" /> Voice message</span>;
    } else if (msg.type === "file" || msg.type === "document") {
      content = <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5 flex-shrink-0" /> Attachment</span>;
    } else if (msg.type === "call") {
      content = <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 flex-shrink-0" /> Call</span>;
    } else {
      content = <span className="truncate">{msg.text}</span>;
    }

    return (
      <span className={`flex items-center gap-1 min-w-0 overflow-hidden ${hasUnread ? "text-light-main dark:text-white font-semibold" : "text-light-muted dark:text-[#A8A8A8]"}`}>
        {isMine && <MessageTick status={msg.status} />}
        <span className="truncate min-w-0">{content}</span>
      </span>
    );
  };

  return (
    <div className="w-full md:w-80 lg:w-[360px] bg-light-surface dark:bg-black border-r border-light-border dark:border-[#262626] flex flex-col h-full flex-shrink-0 select-none relative">
      {/* Top Instagram Direct Header */}
      <div
        className="px-4 pt-3 pb-2.5 space-y-3"
        style={{ paddingTop: "max(12px, env(safe-area-inset-top, 12px))" }}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate("/dashboard/profile")}
            className="flex items-center gap-2 min-h-[40px] text-left group min-w-0"
          >
            <span className="md:hidden font-wordmark text-[28px] leading-none text-light-main dark:text-white tracking-wide">
              MurMur
            </span>
            <span className="hidden md:inline text-lg font-bold tracking-tight text-light-main dark:text-white truncate max-w-[200px]">
              @{currentUser?.username || "messages"}
            </span>
            {unreadCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#FF3040] flex-shrink-0" />
            )}
          </button>

          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setShowMobileNotifs((v) => !v)}
              className="md:hidden relative min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" strokeWidth={1.9} />
              {notifUnread > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF3040]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate("/dashboard/calls")}
              className="md:hidden min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors"
              title="Call History"
              aria-label="Call History"
            >
              <PhoneCall className="w-5 h-5" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => setShowNewChat((v) => !v)}
              className={`min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full transition-colors ${
                showNewChat
                  ? "bg-[#0095F6] text-white"
                  : "text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E]"
              }`}
              title="New Message"
              aria-label="New Message"
            >
              <Edit className="w-5 h-5" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Mobile Notifications Dropdown */}
        {showMobileNotifs && (
          <div className="md:hidden">
            <NotificationPanel onClose={() => setShowMobileNotifs(false)} mobileOverlay />
          </div>
        )}

        {/* New-message friend search panel */}
        {showNewChat && (
          <div className="animate-in fade-in slide-in-from-top-2 duration-150 space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-light-muted dark:text-[#A8A8A8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="To: search friends…"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-light-received dark:bg-[#262626] text-base md:text-sm text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#A8A8A8] focus:outline-none focus:ring-1 focus:ring-[#0095F6]"
              />
              <button
                type="button"
                onClick={closeNewChat}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-muted dark:text-[#A8A8A8] hover:text-light-main dark:hover:text-white"
                aria-label="Close new chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-light-bg dark:bg-[#121212] rounded-xl border border-light-border dark:border-[#262626] overflow-hidden max-h-56 overflow-y-auto">
              {friends.length === 0 ? (
                <div className="py-5 text-center text-xs text-light-muted dark:text-[#A8A8A8]">
                  Add friends in Search to start messaging
                </div>
              ) : friendResults.length === 0 ? (
                <div className="py-5 text-center text-xs text-light-muted dark:text-[#A8A8A8]">
                  No friends match &quot;{userQuery}&quot;
                </div>
              ) : (
                friendResults.map((friend) => (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() => handleSelectNewUser(friend)}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors text-left"
                  >
                    <Avatar
                      src={friend.avatar}
                      alt={friend.displayName}
                      size={40}
                      isOnline={friend.isOnline}
                      showStatus={friend.isOnline}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-light-main dark:text-white truncate">
                        {friend.displayName}
                      </p>
                      <p className="text-xs text-light-muted dark:text-[#A8A8A8] truncate">
                        @{friend.username}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Search Input (Instagram pill) */}
        <div className="relative">
          <Search className="w-4 h-4 text-light-muted dark:text-[#8E8E8E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-light-received dark:bg-[#262626] text-base md:text-sm text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-muted dark:text-[#8E8E8E] hover:text-light-main dark:hover:text-white"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body (Instagram Notes Tray + Tabs + Conversations) */}
      <div
        className="flex-1 overflow-y-auto md:pb-0"
        style={{ paddingBottom: "calc(60px + env(safe-area-inset-bottom, 0px))" }}
      >
        {/* Instagram Notes / Active Friends Horizontal Tray */}
        {!searchQuery && (trayFriends.length > 0 || currentUser) && (
          <div className="px-4 pt-5 pb-3 border-b border-light-border/60 dark:border-[#262626]/80">
            <div className="flex items-end gap-4 overflow-x-auto no-scrollbar pt-2">
              {/* Self Note bubble (classic Instagram Notes card above avatar) */}
              {currentUser && (
                <button
                  type="button"
                  onClick={() => setEditingNote(true)}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0 w-[68px] relative"
                >
                  <div className="relative flex flex-col items-center">
                    <div className="mb-[-10px] z-10 max-w-[74px] px-2.5 py-1 rounded-2xl bg-light-surface dark:bg-[#262626] border border-light-border dark:border-[#363636] shadow-soft text-[10px] font-medium text-light-muted dark:text-[#E5E5E5] truncate">
                      {noteDraft || "Note…"}
                    </div>
                    <Avatar
                      src={currentUser.avatar}
                      alt={currentUser.displayName}
                      size={58}
                    />
                  </div>
                  <span className="text-[11px] text-light-muted dark:text-[#A8A8A8] truncate w-full text-center">
                    Your note
                  </span>
                </button>
              )}

              {trayFriends.map((friend) => (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => handleSelectNewUser(friend)}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0 w-[66px] group"
                >
                  <Avatar
                    src={friend.avatar}
                    alt={friend.displayName}
                    size={58}
                    isOnline={friend.isOnline}
                    showStatus={false}
                    hasRing={friend.isOnline}
                  />
                  <span className="text-[11px] text-light-main dark:text-[#F5F5F5] truncate w-full text-center group-hover:text-[#0095F6] transition-colors">
                    {friend.displayName?.split(" ")[0] || friend.username}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages Header & Filter Chips */}
        <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-light-main dark:text-white">Messages</span>
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            {[
              { id: "all",    label: "Primary" },
              { id: "unread", label: "Unread"  },
              { id: "pinned", label: "Pinned"  }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1 rounded-full transition-colors ${
                  activeTab === tab.id
                    ? "bg-light-main dark:bg-white text-light-surface dark:text-black font-bold"
                    : "bg-light-received dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8] hover:text-light-main dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Item List */}
        {conversationsLoading && conversations.length === 0 ? (
          <div className="flex items-center justify-center py-12 gap-2 text-light-muted dark:text-[#A8A8A8]">
            <Loader2 className="w-5 h-5 animate-spin text-[#0095F6]" />
            <span className="text-sm">Loading chats…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-light-muted dark:text-[#A8A8A8]">
            <div className="w-14 h-14 rounded-full border-2 border-light-border dark:border-[#363636] flex items-center justify-center mx-auto mb-3">
              <UserRound className="w-6 h-6 opacity-50" />
            </div>
            <p className="text-sm font-semibold text-light-main dark:text-white">No messages yet</p>
            <p className="text-xs mt-1">
              Tap the compose button above to start a chat with a friend.
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((item) => {
              const isSelected  = activeConversationId === item.id;
              const isTypingNow = typingIndicators[item.id] || false;
              const hasUnread   = item.unreadCount > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    selectConversation(item.id);
                    if (onSelectChat) onSelectChat(item.id);
                  }}
                  className={`w-full text-left flex items-center gap-3.5 px-4 py-2.5 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-black/5 dark:bg-[#1C1C1E]"
                      : "hover:bg-black/[0.03] dark:hover:bg-[#121212] active:bg-black/5 dark:active:bg-[#1C1C1E]"
                  }`}
                >
                  <Avatar
                    src={item.friend.avatar}
                    alt={item.friend.displayName}
                    size={54}
                    isOnline={item.friend.isOnline}
                    showStatus={item.friend.isOnline && !hasUnread}
                    hasRing={hasUnread}
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span
                        className={`text-sm truncate ${
                          hasUnread
                            ? "font-bold text-light-main dark:text-white"
                            : "font-medium text-light-main dark:text-[#F5F5F5]"
                        }`}
                      >
                        {item.friend.displayName}
                      </span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {item.pinned && <Pin className="w-3 h-3 text-[#0095F6]" />}
                        <span className={`text-[11px] ${hasUnread ? "text-[#0095F6] font-semibold" : "text-light-muted dark:text-[#8E8E8E]"}`}>
                          {item.updatedAt}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <div className="truncate flex-1 min-w-0">
                        {renderMessagePreview(item.lastMessage, item.id, hasUnread)}
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isTypingNow && !hasUnread ? (
                          <span className="w-2 h-2 rounded-full bg-[#0095F6] animate-pulse" />
                        ) : hasUnread ? (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#0095F6]" title={`${item.unreadCount} unread`} />
                        ) : null}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Instagram Note Modal */}
      {editingNote && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingNote(false)}
        >
          <form
            onSubmit={saveNote}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-light-surface dark:bg-[#1C1C1E] border border-light-border dark:border-[#262626] rounded-2xl p-5 space-y-4 shadow-soft-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-light-main dark:text-white">Share a note</h3>
              <button
                type="button"
                onClick={() => setEditingNote(false)}
                className="p-1 text-light-muted dark:text-[#A8A8A8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              maxLength={60}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Share what's on your mind…"
              className="w-full px-3.5 py-2.5 rounded-xl bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-sm text-light-main dark:text-white focus:outline-none focus:border-[#0095F6]"
            />
            <div className="flex justify-between items-center text-[11px] text-light-muted dark:text-[#A8A8A8]">
              <span>{noteDraft.length}/60</span>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold"
              >
                Share
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ConversationList;
