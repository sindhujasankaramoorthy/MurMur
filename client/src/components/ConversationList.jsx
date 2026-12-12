// client/src/components/ConversationList.jsx
import React, { useState } from "react";
import {
  Search, Pin, Image as ImageIcon, Mic, FileText, X,
  MessageSquarePlus, Loader2, UserRound, Phone, Check, CheckCheck
} from "lucide-react";
import Avatar from "./Avatar";
import PullToRefresh from "./PullToRefresh";
import { useChat } from "../context/ChatContext";
import { haptic } from "../utils/haptics";
import { triggerRipple } from "../utils/ripple";

const ConversationList = ({ onSelectChat }) => {
  const {
    conversations,
    activeConversationId,
    selectConversation,
    friends,
    typingIndicators,
    startChatWithUser,
    loadConversations,
    conversationsLoading,
    currentUser
  } = useChat();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // ── New-message friend search (client-side, friends only) ───────────────────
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
    if (onSelectChat) onSelectChat(convId);
  };

  const closeNewChat = () => {
    setShowNewChat(false);
    setUserQuery("");
  };

  // ── Build conversation items ─────────────────────────────────────────────────
  const conversationItems = conversations
    .map((conv) => {
      // Real API conversations embed participant; mock ones link to friends list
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

  const unreadCount = conversationItems.filter((i) => i.unreadCount > 0).length;

  const MessageTick = ({ status }) => {
    if (status === "seen") return <CheckCheck className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />;
    if (status === "delivered") return <CheckCheck className="w-3.5 h-3.5 text-light-muted dark:text-dark-muted flex-shrink-0" />;
    return <Check className="w-3.5 h-3.5 text-light-muted dark:text-dark-muted flex-shrink-0" />;
  };

  const renderMessagePreview = (msg, convId) => {
    if (typingIndicators[convId]) {
      return (
        <span className="text-primary dark:text-secondary font-medium animate-pulse text-xs">
          typing…
        </span>
      );
    }
    if (!msg) return null;

    const isMine = msg.senderId && msg.senderId === currentUser?.id;

    let content;
    if (msg.type === "image") {
      content = (
        <span className="flex items-center gap-1 text-light-muted dark:text-dark-muted">
          <ImageIcon className="w-3.5 h-3.5 text-primary flex-shrink-0" /> Photo
        </span>
      );
    } else if (msg.type === "voice") {
      content = (
        <span className="flex items-center gap-1 text-light-muted dark:text-dark-muted">
          <Mic className="w-3.5 h-3.5 text-primary flex-shrink-0" /> Voice note
        </span>
      );
    } else if (msg.type === "file" || msg.type === "document") {
      content = (
        <span className="flex items-center gap-1 text-light-muted dark:text-dark-muted">
          <FileText className="w-3.5 h-3.5 text-primary flex-shrink-0" /> Document
        </span>
      );
    } else if (msg.type === "call") {
      content = (
        <span className="flex items-center gap-1 text-light-muted dark:text-dark-muted">
          <Phone className="w-3.5 h-3.5 text-primary flex-shrink-0" /> Call
        </span>
      );
    } else {
      content = <span className="truncate">{msg.text}</span>;
    }

    return (
      <span className="flex items-center gap-1 min-w-0 overflow-hidden">
        {isMine && <MessageTick status={msg.status} />}
        <span className="truncate min-w-0">{content}</span>
      </span>
    );
  };

  return (
    <div className="w-full md:w-80 lg:w-96 bg-light-surface dark:bg-dark-surface border-r border-light-border dark:border-dark-border flex flex-col h-full flex-shrink-0 select-none">
      {/* Top Header */}
      <div className="p-4 border-b border-light-border/60 dark:border-dark-border/60 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-light-main dark:text-dark-main">Messages</h2>
            <p className="text-xs text-light-muted dark:text-dark-muted">
              {conversations.length} active chats
              {unreadCount > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary text-white text-[10px] font-bold">
                  {unreadCount}
                </span>
              )}
            </p>
          </div>
          {/* New Message button */}
          <button
            onClick={() => setShowNewChat((v) => !v)}
            className={`p-2 rounded-xl transition-colors ${
              showNewChat
                ? "bg-primary text-white"
                : "text-light-muted dark:text-dark-muted hover:text-primary hover:bg-light-bg dark:hover:bg-dark-bg"
            }`}
            title="New Message"
          >
            <MessageSquarePlus className="w-5 h-5" />
          </button>
        </div>

        {/* New-message friend search panel */}
        {showNewChat && (
          <div className="animate-in fade-in slide-in-from-top-2 duration-150 space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Search friends…"
                className="w-full pl-10 pr-9 py-2 rounded-xl bg-light-bg dark:bg-dark-bg border border-primary/50 text-base md:text-sm text-light-main dark:text-dark-main placeholder:text-light-muted dark:placeholder:text-dark-muted focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
              <button
                onClick={closeNewChat}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-light-muted hover:text-light-main"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Friend results */}
            <div className="bg-light-bg dark:bg-dark-bg rounded-xl border border-light-border/60 dark:border-dark-border/60 overflow-hidden max-h-52 overflow-y-auto">
              {friends.length === 0 ? (
                <div className="py-4 text-center text-xs text-light-muted dark:text-dark-muted">
                  Add friends first to start a conversation
                </div>
              ) : friendResults.length === 0 ? (
                <div className="py-4 text-center text-xs text-light-muted dark:text-dark-muted">
                  No friends match &quot;{userQuery}&quot;
                </div>
              ) : (
                friendResults.map((friend) => (
                  <button
                    key={friend.id}
                    onClick={() => handleSelectNewUser(friend)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-light-surface dark:hover:bg-dark-surface transition-colors text-left"
                  >
                    {friend.avatar ? (
                      <img
                        src={friend.avatar}
                        alt={friend.displayName}
                        className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <UserRound className="w-5 h-5 text-primary" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-light-main dark:text-dark-main truncate">
                        {friend.displayName}
                      </p>
                      <p className="text-xs text-light-muted dark:text-dark-muted truncate">
                        @{friend.username}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border/60 dark:border-dark-border/60 text-base md:text-sm text-light-main dark:text-dark-main placeholder:text-light-muted dark:placeholder:text-dark-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-light-muted hover:text-light-main"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 p-1 bg-light-bg dark:bg-dark-bg rounded-xl text-xs font-semibold">
          {[
            { id: "all",    label: "All Chats" },
            { id: "unread", label: "Unread"    },
            { id: "pinned", label: "Pinned"    }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-1.5 rounded-lg transition-all ${
                activeTab === tab.id
                  ? "bg-light-surface dark:bg-dark-surface text-primary shadow-soft-sm"
                  : "text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Item List */}
      <PullToRefresh
        onRefresh={loadConversations}
        className="flex-1 overflow-y-auto divide-y divide-light-border/40 dark:divide-dark-border/40 pb-[60px] md:pb-0"
      >
        {conversationsLoading ? (
          <div className="flex items-center justify-center py-12 gap-2 text-light-muted dark:text-dark-muted">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-sm">Loading chats…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-light-muted dark:text-dark-muted">
            <MessageSquarePlus className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">No conversations yet</p>
            <p className="text-xs mt-1">
              Click the{" "}
              <span className="text-primary font-semibold">
                <MessageSquarePlus className="w-3.5 h-3.5 inline" />
              </span>{" "}
              button to find someone to chat with.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const isSelected   = activeConversationId === item.id;
            const isTypingNow  = typingIndicators[item.id] || false;
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  triggerRipple(e);
                  haptic.light();
                  selectConversation(item.id);
                  if (onSelectChat) onSelectChat(item.id);
                }}
                className={`ripple-surface flex items-center gap-3.5 p-3.5 cursor-pointer transition-all relative active:scale-[0.985] ${
                  isSelected
                    ? "bg-[#DCD5F7]/30 dark:bg-[#50638F]/25 border-l-4 border-primary"
                    : "hover:bg-light-bg/70 dark:hover:bg-dark-bg/60 border-l-4 border-transparent"
                }`}
              >
                <Avatar
                  src={item.friend.avatar}
                  alt={item.friend.displayName}
                  size={48}
                  isOnline={item.friend.isOnline}
                  showStatus={true}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-sm truncate font-semibold ${
                        isSelected
                          ? "text-primary dark:text-secondary font-bold"
                          : "text-light-main dark:text-dark-main"
                      }`}
                    >
                      {item.friend.displayName}
                    </span>
                    <span className="text-[11px] text-light-muted dark:text-dark-muted flex-shrink-0 ml-2">
                      {item.updatedAt}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="truncate text-light-muted dark:text-dark-muted flex-1 min-w-0">
                      {renderMessagePreview(item.lastMessage, item.id)}
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {item.pinned && <Pin className="w-3.5 h-3.5 text-primary fill-primary/30" />}
                      {isTypingNow && !item.unreadCount ? (
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                      ) : item.unreadCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-primary text-white text-[11px] font-bold shadow-soft-sm">
                          {item.unreadCount}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </PullToRefresh>
    </div>
  );
};

export default ConversationList;
