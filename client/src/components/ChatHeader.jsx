// client/src/components/ChatHeader.jsx
import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft, MoreVertical, Palette, Trash2, X,
  AlertTriangle, Image, FileText, Download, Film, Lock, Phone, Video, Search, Pin, PinOff
} from "lucide-react";
import Avatar from "./Avatar";
import MediaLightbox from "./MediaLightbox";
import ChatSearch from "./ChatSearch";
import { useChat } from "../context/ChatContext";
import { useCall } from "../context/CallContext";
import { useBackClose } from "../hooks/useBackClose";

const formatLastSeen = (lastSeenAt) => {
  if (!lastSeenAt) return "Recently";
  const diff = Date.now() - new Date(lastSeenAt).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 1)   return "Just now";
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "Yesterday";
  if (days < 7)   return `${days}d ago`;
  return new Date(lastSeenAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const formatBytes = (b) => {
  if (!b) return "";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

const ChatHeader = ({ participant, onBack, onToggleThemeCustomizer }) => {
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [infoTab, setInfoTab]             = useState("info");
  const [lightbox, setLightbox]           = useState(null);
  const [showMenu, setShowMenu]           = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showSearch, setShowSearch]       = useState(false);
  const { clearChat, togglePin, activeConversationId, activeConversation, typingIndicators, messages } = useChat();
  const { startCall, activeCall } = useCall();
  const menuRef = useRef(null);

  useBackClose(showInfoPanel, () => { setShowInfoPanel(false); setInfoTab("info"); });
  useBackClose(showClearConfirm, () => setShowClearConfirm(false));
  useBackClose(showSearch, () => setShowSearch(false));
  useBackClose(Boolean(lightbox), () => setLightbox(null));

  const mediaImages = (messages[activeConversationId] || []).filter((m) => m.type === "image" && m.mediaUrl);
  const mediaVideos = (messages[activeConversationId] || []).filter((m) => m.type === "video" && m.mediaUrl);
  const mediaFiles  = (messages[activeConversationId] || []).filter((m) => m.type === "file"  && m.mediaUrl);
  const totalMedia  = mediaImages.length + mediaVideos.length + mediaFiles.length;

  const isTyping = typingIndicators[activeConversationId] || false;

  useEffect(() => {
    if (!showMenu) return;
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showMenu]);

  // Lock scroll behind info panel
  useEffect(() => {
    document.body.style.overflow = showInfoPanel ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [showInfoPanel]);

  const closeInfo = () => { setShowInfoPanel(false); setInfoTab("info"); };

  const navigateToMessage = (messageId) => {
    if (!messageId) return;
    const el = document.querySelector(`[data-message-id="${messageId}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.animate(
      [{ backgroundColor: "rgba(99,102,241,0.3)" }, { backgroundColor: "transparent" }],
      { duration: 1400, easing: "ease-out" }
    );
  };

  if (!participant) return null;

  return (
    <>
      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <div
        className="px-3 md:px-5 bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border flex items-center justify-between select-none flex-shrink-0 z-10"
        style={{
          minHeight: "calc(56px + env(safe-area-inset-top, 0px))",
          paddingTop: "env(safe-area-inset-top, 0px)"
        }}
      >
        {/* Left */}
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              aria-label="Back to chats"
              className="md:hidden p-2 -ml-1 rounded-xl text-light-muted dark:text-dark-muted hover:bg-light-bg dark:hover:bg-dark-bg active:scale-90 transition-all flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowInfoPanel(true)}
            className="flex items-center gap-2.5 min-w-0 group text-left"
          >
            <Avatar
              src={participant.avatar}
              alt={participant.displayName}
              size={38}
              isOnline={participant.isOnline}
              showStatus
            />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-light-main dark:text-dark-main group-hover:text-primary transition-colors truncate">
                {participant.displayName}
              </h3>
              <p className="text-[11px] text-light-muted dark:text-dark-muted flex items-center gap-1 leading-tight">
                {isTyping ? (
                  <span className="text-primary dark:text-secondary font-medium animate-pulse">typing…</span>
                ) : (
                  <>
                    <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${participant.isOnline ? "bg-emerald-400" : "bg-slate-400"}`} />
                    {participant.statusText || (participant.isOnline ? "Online" : `Last seen ${formatLastSeen(participant.lastSeenAt)}`)}
                  </>
                )}
              </p>
            </div>
          </button>
        </div>

        {/* Right */}
        <div className="flex items-center gap-0.5 flex-shrink-0">
          {/* Search */}
          <button
            onClick={() => setShowSearch((v) => !v)}
            className={`p-2 rounded-xl transition-colors ${
              showSearch
                ? "bg-primary/15 text-primary"
                : "text-light-muted dark:text-dark-muted hover:text-primary hover:bg-light-bg dark:hover:bg-dark-bg"
            }`}
            title="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Voice call button */}
          <button
            onClick={() => startCall(participant.id, participant.displayName, participant.avatar, "voice")}
            disabled={!!activeCall}
            className="p-2 rounded-xl text-light-muted dark:text-dark-muted hover:text-emerald-500 hover:bg-light-bg dark:hover:bg-dark-bg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Voice Call"
          >
            <Phone className="w-5 h-5" />
          </button>

          {/* Video call button */}
          <button
            onClick={() => startCall(participant.id, participant.displayName, participant.avatar, "video")}
            disabled={!!activeCall}
            className="p-2 rounded-xl text-light-muted dark:text-dark-muted hover:text-indigo-400 hover:bg-light-bg dark:hover:bg-dark-bg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Video Call"
          >
            <Video className="w-5 h-5" />
          </button>

          {onToggleThemeCustomizer && (
            <button
              onClick={onToggleThemeCustomizer}
              className="p-2 rounded-xl text-light-muted dark:text-dark-muted hover:text-primary hover:bg-light-bg dark:hover:bg-dark-bg transition-colors"
              title="Chat Theme"
            >
              <Palette className="w-5 h-5" />
            </button>
          )}

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowMenu(!showMenu)}
              className={`p-2 rounded-xl transition-colors ${
                showMenu
                  ? "bg-light-bg dark:bg-dark-bg text-primary"
                  : "text-light-muted dark:text-dark-muted hover:text-primary hover:bg-light-bg dark:hover:bg-dark-bg"
              }`}
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-44 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl shadow-soft-lg py-1 z-30">
                <button
                  onClick={() => { setShowInfoPanel(true); setShowMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-light-main dark:text-dark-main hover:bg-light-bg dark:hover:bg-dark-bg transition-colors text-left"
                >
                  <Image className="w-4 h-4 text-primary" />
                  Conversation Info
                </button>
                <button
                  onClick={() => { togglePin(activeConversationId); setShowMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-light-main dark:text-dark-main hover:bg-light-bg dark:hover:bg-dark-bg transition-colors text-left"
                >
                  {activeConversation?.pinned
                    ? <><PinOff className="w-4 h-4 text-amber-500" /> Unpin Chat</>
                    : <><Pin className="w-4 h-4 text-amber-500" /> Pin Chat</>
                  }
                </button>
                <div className="my-1 h-px bg-light-border/60 dark:bg-dark-border/60 mx-2" />
                <button
                  onClick={() => { setShowClearConfirm(true); setShowMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors text-left"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear Chat
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Chat Search bar ─────────────────────────────────────────── */}
      {showSearch && (
        <ChatSearch
          conversationId={activeConversationId}
          onNavigate={(messageId) => navigateToMessage(messageId)}
          onClose={() => setShowSearch(false)}
        />
      )}

      {/* ── Info Panel — bottom sheet on mobile, centered modal on desktop ── */}
      {showInfoPanel && createPortal(
        <div
          className="fixed inset-0 z-[80] flex flex-col justify-end md:items-center md:justify-center"
          onClick={closeInfo}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />

          {/* Sheet / Modal */}
          <div
            className="relative w-full md:max-w-sm bg-light-surface dark:bg-dark-surface md:rounded-3xl rounded-t-3xl shadow-2xl flex flex-col"
            style={{ maxHeight: "90dvh" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle on mobile */}
            <div className="md:hidden flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-light-border dark:bg-dark-border" />
            </div>

            {/* Header row */}
            <div className="flex items-center justify-between px-5 pt-3 md:pt-5 pb-2 flex-shrink-0">
              <h3 className="text-base font-bold text-light-main dark:text-dark-main">Chat Info</h3>
              <button
                onClick={closeInfo}
                className="p-1.5 rounded-xl text-light-muted hover:text-light-main hover:bg-light-bg dark:hover:bg-dark-bg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Avatar + name */}
            <div className="flex items-center gap-3.5 px-5 py-3 flex-shrink-0">
              <Avatar
                src={participant.avatar}
                alt={participant.displayName}
                size={56}
                isOnline={participant.isOnline}
                showStatus
              />
              <div>
                <h4 className="text-base font-semibold text-light-main dark:text-dark-main leading-tight">
                  {participant.displayName}
                </h4>
                <p className="text-xs text-light-muted dark:text-dark-muted">@{participant.username}</p>
                {participant.bio && (
                  <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5 italic">
                    "{participant.bio}"
                  </p>
                )}
              </div>
            </div>

            {/* Stats row */}
            <div className="mx-5 mb-3 p-3 rounded-2xl bg-light-bg dark:bg-dark-bg flex items-center gap-3 flex-shrink-0">
              <div className="flex-1 text-center">
                <p className="text-xs text-light-muted dark:text-dark-muted">Status</p>
                <p className={`text-xs font-bold mt-0.5 flex items-center justify-center gap-1 ${participant.isOnline ? "text-emerald-500" : "text-light-muted dark:text-dark-muted"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${participant.isOnline ? "bg-emerald-400" : "bg-slate-400"}`} />
                  {participant.isOnline ? "Online" : `Last seen ${formatLastSeen(participant.lastSeenAt)}`}
                </p>
              </div>
              <div className="w-px h-8 bg-light-border dark:bg-dark-border" />
              <div className="flex-1 text-center">
                <p className="text-xs text-light-muted dark:text-dark-muted">Media</p>
                <p className="text-xs font-bold text-light-main dark:text-dark-main mt-0.5">{totalMedia}</p>
              </div>
              <div className="w-px h-8 bg-light-border dark:bg-dark-border" />
              <div className="flex-1 text-center">
                <p className="text-xs text-light-muted dark:text-dark-muted">Encryption</p>
                <p className="text-xs font-bold text-emerald-500 mt-0.5 flex items-center justify-center gap-1">
                  <Lock className="w-2.5 h-2.5" /> E2E
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-light-border dark:border-dark-border mx-5 flex-shrink-0">
              {["info", "media"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setInfoTab(tab)}
                  className={`flex-1 py-2 text-xs font-semibold transition-colors border-b-2 capitalize ${
                    infoTab === tab
                      ? "border-primary text-primary"
                      : "border-transparent text-light-muted dark:text-dark-muted"
                  }`}
                >
                  {tab === "media" && totalMedia > 0 ? `Media (${totalMedia})` : tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto flex-1 px-5 py-4">
              {infoTab === "info" && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-2.5 border-b border-light-border/50 dark:border-dark-border/50">
                    <span className="text-light-muted dark:text-dark-muted text-xs">Username</span>
                    <span className="text-xs font-semibold text-light-main dark:text-dark-main">@{participant.username}</span>
                  </div>
                  <div className="flex justify-between py-2.5 border-b border-light-border/50 dark:border-dark-border/50">
                    <span className="text-light-muted dark:text-dark-muted text-xs">Mutual friends</span>
                    <span className="text-xs font-semibold text-light-main dark:text-dark-main">{participant.mutualFriends || 0}</span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-light-muted dark:text-dark-muted text-xs">Last seen</span>
                    <span className="text-xs font-semibold text-light-main dark:text-dark-main">
                      {participant.isOnline ? "Now" : formatLastSeen(participant.lastSeenAt)}
                    </span>
                  </div>
                </div>
              )}

              {infoTab === "media" && (
                <div className="space-y-5">
                  {(mediaImages.length > 0 || mediaVideos.length > 0) && (
                    <div>
                      <p className="text-[10px] font-bold text-light-muted dark:text-dark-muted uppercase tracking-widest mb-2">
                        Photos & Videos
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[...mediaImages, ...mediaVideos].reverse().map((msg) => (
                          <button
                            key={msg.id}
                            type="button"
                            onClick={() => setLightbox({ src: msg.mediaUrl, type: msg.type === "video" ? "video" : "image", fileName: msg.originalFileName || msg.fileName })}
                            className="relative aspect-square rounded-xl overflow-hidden bg-light-bg dark:bg-dark-bg group"
                          >
                            {msg.type === "image" ? (
                              <img src={msg.mediaUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-black/30">
                                <Film className="w-6 h-6 text-white/80" />
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {mediaFiles.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-light-muted dark:text-dark-muted uppercase tracking-widest mb-2">
                        Documents
                      </p>
                      <div className="space-y-2">
                        {mediaFiles.reverse().map((msg) => (
                          <div key={msg.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-light-bg dark:bg-dark-bg">
                            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <FileText className="w-4 h-4 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-light-main dark:text-dark-main truncate">
                                {msg.originalFileName || msg.fileName || "Document"}
                              </p>
                              {msg.fileSize && <p className="text-[10px] text-light-muted dark:text-dark-muted">{formatBytes(msg.fileSize)}</p>}
                            </div>
                            <a
                              href={msg.mediaUrl}
                              download={msg.originalFileName || "document"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg text-light-muted hover:text-primary hover:bg-primary/10 transition-colors flex-shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {totalMedia === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <div className="w-12 h-12 rounded-2xl bg-light-bg dark:bg-dark-bg flex items-center justify-center mb-3">
                        <Image className="w-6 h-6 text-light-muted dark:text-dark-muted" />
                      </div>
                      <p className="text-sm font-semibold text-light-main dark:text-dark-main">No media yet</p>
                      <p className="text-xs text-light-muted dark:text-dark-muted mt-1">Photos, videos and files will appear here</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 pb-5 md:pb-5 pt-2 flex-shrink-0" style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
              <button
                onClick={closeInfo}
                className="w-full py-3 rounded-2xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors shadow-soft"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Clear Chat confirm ───────────────────────────────────────── */}
      {showClearConfirm && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[85] flex items-center justify-center p-4" onClick={() => setShowClearConfirm(false)}>
          <div className="bg-light-surface dark:bg-dark-surface rounded-3xl max-w-sm w-full p-5 shadow-soft-lg space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-light-main dark:text-dark-main">Clear Chat?</h3>
                <p className="text-xs text-light-muted dark:text-dark-muted mt-1 leading-relaxed">
                  All messages with <strong>{participant.displayName}</strong> will be deleted. This can't be undone.
                </p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-light-border dark:border-dark-border text-xs font-semibold text-light-main dark:text-dark-main hover:bg-light-bg dark:hover:bg-dark-bg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => { clearChat(activeConversationId); setShowClearConfirm(false); onBack?.(); }}
                className="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold transition-colors"
              >
                Clear Chat
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {lightbox && (
        <MediaLightbox src={lightbox.src} type={lightbox.type} fileName={lightbox.fileName} onClose={() => setLightbox(null)} />
      )}
    </>
  );
};

export default ChatHeader;
