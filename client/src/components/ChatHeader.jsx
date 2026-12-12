// client/src/components/ChatHeader.jsx
import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft, MoreVertical, Palette, Trash2, X,
  AlertTriangle, Image, FileText, Download, Film, Lock, Phone, Video, Search, Pin, PinOff, Info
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
      [{ backgroundColor: "rgba(0,149,246,0.28)" }, { backgroundColor: "transparent" }],
      { duration: 1400, easing: "ease-out" }
    );
  };

  if (!participant) return null;

  return (
    <>
      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <div
        className="px-2 md:px-5 bg-light-surface/95 dark:bg-black/95 backdrop-blur-md border-b border-light-border dark:border-[#262626] flex items-center justify-between select-none flex-shrink-0 z-10"
        style={{
          minHeight: "calc(56px + env(safe-area-inset-top, 0px))",
          paddingTop: "env(safe-area-inset-top, 0px)"
        }}
      >
        {/* Left */}
        <div className="flex items-center gap-1.5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to messages"
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowInfoPanel(true)}
            className="flex items-center gap-2.5 min-w-0 group text-left py-1"
          >
            <Avatar
              src={participant.avatar}
              alt={participant.displayName}
              size={36}
              isOnline={participant.isOnline}
              showStatus
            />
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-light-main dark:text-white group-hover:text-[#0095F6] transition-colors truncate leading-tight">
                {participant.displayName}
              </h3>
              <p className="text-[11px] text-light-muted dark:text-[#A8A8A8] flex items-center gap-1 leading-tight truncate">
                {isTyping ? (
                  <span className="text-[#0095F6] font-semibold animate-pulse">typing…</span>
                ) : (
                  <>
                    {participant.isOnline ? "Active now" : `@${participant.username} · ${formatLastSeen(participant.lastSeenAt)}`}
                  </>
                )}
              </p>
            </div>
          </button>
        </div>

        {/* Right */}
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => startCall(participant.id, participant.displayName, participant.avatar, "voice")}
            disabled={!!activeCall}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors disabled:opacity-40"
            title="Voice Call"
            aria-label="Voice Call"
          >
            <Phone className="w-5 h-5" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => startCall(participant.id, participant.displayName, participant.avatar, "video")}
            disabled={!!activeCall}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors disabled:opacity-40"
            title="Video Call"
            aria-label="Video Call"
          >
            <Video className="w-5 h-5" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => setShowSearch((v) => !v)}
            className={`hidden sm:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-full transition-colors ${
              showSearch
                ? "bg-[#0095F6]/15 text-[#0095F6]"
                : "text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E]"
            }`}
            title="Search chat"
            aria-label="Search chat"
          >
            <Search className="w-[19px] h-[19px]" strokeWidth={1.9} />
          </button>

          {onToggleThemeCustomizer && (
            <button
              type="button"
              onClick={onToggleThemeCustomizer}
              className="hidden sm:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-full text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors"
              title="Chat Theme"
              aria-label="Chat Theme"
            >
              <Palette className="w-[19px] h-[19px]" strokeWidth={1.9} />
            </button>
          )}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setShowMenu(!showMenu)}
              aria-label="Conversation options"
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors ${
                showMenu
                  ? "bg-black/5 dark:bg-[#262626] text-[#0095F6]"
                  : "text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-[#1C1C1E]"
              }`}
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-48 bg-light-surface dark:bg-[#262626] border border-light-border dark:border-[#363636] rounded-2xl shadow-soft-lg py-1.5 z-30">
                <button
                  type="button"
                  onClick={() => { setShowInfoPanel(true); setShowMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
                >
                  <Info className="w-4 h-4 text-[#0095F6]" />
                  Details
                </button>
                <button
                  type="button"
                  onClick={() => { setShowSearch((v) => !v); setShowMenu(false); }}
                  className="sm:hidden w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
                >
                  <Search className="w-4 h-4 text-[#0095F6]" />
                  Search messages
                </button>
                {onToggleThemeCustomizer && (
                  <button
                    type="button"
                    onClick={() => { onToggleThemeCustomizer(); setShowMenu(false); }}
                    className="sm:hidden w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
                  >
                    <Palette className="w-4 h-4 text-[#E1306C]" />
                    Chat Theme
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { togglePin(activeConversationId); setShowMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
                >
                  {activeConversation?.pinned
                    ? <><PinOff className="w-4 h-4 text-amber-400" /> Unpin Chat</>
                    : <><Pin className="w-4 h-4 text-amber-400" /> Pin Chat</>
                  }
                </button>
                <div className="my-1 h-px bg-light-border/60 dark:bg-[#363636] mx-2" />
                <button
                  type="button"
                  onClick={() => { setShowClearConfirm(true); setShowMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#FF3040] hover:bg-rose-500/10 transition-colors text-left"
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
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />

          <div
            className="relative w-full md:max-w-sm bg-light-surface dark:bg-[#1C1C1E] border-t md:border border-light-border dark:border-[#262626] md:rounded-2xl rounded-t-3xl shadow-2xl flex flex-col"
            style={{ maxHeight: "90dvh" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:hidden flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-light-border dark:bg-[#363636]" />
            </div>

            <div className="flex items-center justify-between px-5 pt-3 md:pt-5 pb-2 flex-shrink-0">
              <h3 className="text-base font-bold text-light-main dark:text-white">Details</h3>
              <button
                type="button"
                onClick={closeInfo}
                className="p-1.5 rounded-full text-light-muted hover:text-light-main dark:hover:text-white hover:bg-black/5 dark:hover:bg-[#262626] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3.5 px-5 py-3 flex-shrink-0">
              <Avatar
                src={participant.avatar}
                alt={participant.displayName}
                size={56}
                isOnline={participant.isOnline}
                showStatus
                hasRing={participant.isOnline}
              />
              <div>
                <h4 className="text-base font-semibold text-light-main dark:text-white leading-tight">
                  {participant.displayName}
                </h4>
                <p className="text-xs text-light-muted dark:text-[#A8A8A8]">@{participant.username}</p>
                {participant.bio && (
                  <p className="text-xs text-light-muted dark:text-[#A8A8A8] mt-0.5 italic">
                    "{participant.bio}"
                  </p>
                )}
              </div>
            </div>

            <div className="mx-5 mb-3 p-3 rounded-2xl bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#262626] flex items-center gap-3 flex-shrink-0">
              <div className="flex-1 text-center">
                <p className="text-xs text-light-muted dark:text-[#A8A8A8]">Status</p>
                <p className={`text-xs font-bold mt-0.5 flex items-center justify-center gap-1 ${participant.isOnline ? "text-[#1CD14F]" : "text-light-muted dark:text-[#A8A8A8]"}`}>
                  {participant.isOnline ? "Active now" : formatLastSeen(participant.lastSeenAt)}
                </p>
              </div>
              <div className="w-px h-8 bg-light-border dark:bg-[#262626]" />
              <div className="flex-1 text-center">
                <p className="text-xs text-light-muted dark:text-[#A8A8A8]">Media</p>
                <p className="text-xs font-bold text-light-main dark:text-white mt-0.5">{totalMedia}</p>
              </div>
              <div className="w-px h-8 bg-light-border dark:bg-[#262626]" />
              <div className="flex-1 text-center">
                <p className="text-xs text-light-muted dark:text-[#A8A8A8]">Privacy</p>
                <p className="text-xs font-bold text-[#1CD14F] mt-0.5 flex items-center justify-center gap-1">
                  <Lock className="w-2.5 h-2.5" /> Private
                </p>
              </div>
            </div>

            <div className="flex border-b border-light-border dark:border-[#262626] mx-5 flex-shrink-0">
              {["info", "media"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInfoTab(tab)}
                  className={`flex-1 py-2 text-xs font-semibold transition-colors border-b-2 capitalize ${
                    infoTab === tab
                      ? "border-light-main dark:border-white text-light-main dark:text-white"
                      : "border-transparent text-light-muted dark:text-[#A8A8A8]"
                  }`}
                >
                  {tab === "media" && totalMedia > 0 ? `Media (${totalMedia})` : tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto flex-1 px-5 py-4">
              {infoTab === "info" && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-2.5 border-b border-light-border/50 dark:border-[#262626]">
                    <span className="text-light-muted dark:text-[#A8A8A8] text-xs">Username</span>
                    <span className="text-xs font-semibold text-light-main dark:text-white">@{participant.username}</span>
                  </div>
                  <div className="flex justify-between py-2.5 border-b border-light-border/50 dark:border-[#262626]">
                    <span className="text-light-muted dark:text-[#A8A8A8] text-xs">Mutual friends</span>
                    <span className="text-xs font-semibold text-light-main dark:text-white">{participant.mutualFriends || 0}</span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-light-muted dark:text-[#A8A8A8] text-xs">Last active</span>
                    <span className="text-xs font-semibold text-light-main dark:text-white">
                      {participant.isOnline ? "Now" : formatLastSeen(participant.lastSeenAt)}
                    </span>
                  </div>
                </div>
              )}

              {infoTab === "media" && (
                <div className="space-y-5">
                  {(mediaImages.length > 0 || mediaVideos.length > 0) && (
                    <div>
                      <p className="text-[10px] font-bold text-light-muted dark:text-[#A8A8A8] uppercase tracking-widest mb-2">
                        Photos & Videos
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {[...mediaImages, ...mediaVideos].reverse().map((msg) => (
                          <button
                            key={msg.id}
                            type="button"
                            onClick={() => setLightbox({ src: msg.mediaUrl, type: msg.type === "video" ? "video" : "image", fileName: msg.originalFileName || msg.fileName })}
                            className="relative aspect-square overflow-hidden bg-light-bg dark:bg-[#262626] group"
                          >
                            {msg.type === "image" ? (
                              <img src={msg.mediaUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-black/40">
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
                      <p className="text-[10px] font-bold text-light-muted dark:text-[#A8A8A8] uppercase tracking-widest mb-2">
                        Documents
                      </p>
                      <div className="space-y-2">
                        {mediaFiles.reverse().map((msg) => (
                          <div key={msg.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-light-bg dark:bg-[#262626]">
                            <div className="w-9 h-9 rounded-lg bg-[#0095F6]/15 flex items-center justify-center flex-shrink-0">
                              <FileText className="w-4 h-4 text-[#0095F6]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-light-main dark:text-white truncate">
                                {msg.originalFileName || msg.fileName || "Document"}
                              </p>
                              {msg.fileSize && <p className="text-[10px] text-light-muted dark:text-[#A8A8A8]">{formatBytes(msg.fileSize)}</p>}
                            </div>
                            <a
                              href={msg.mediaUrl}
                              download={msg.originalFileName || "document"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg text-light-muted hover:text-[#0095F6] transition-colors flex-shrink-0"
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
                      <div className="w-12 h-12 rounded-full border border-light-border dark:border-[#363636] flex items-center justify-center mb-3">
                        <Image className="w-5 h-5 text-light-muted dark:text-[#A8A8A8]" />
                      </div>
                      <p className="text-sm font-semibold text-light-main dark:text-white">No shared media</p>
                      <p className="text-xs text-light-muted dark:text-[#A8A8A8] mt-1">Photos, videos and files will appear here</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 pt-2 flex-shrink-0" style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom, 16px))" }}>
              <button
                type="button"
                onClick={closeInfo}
                className="w-full py-2.5 rounded-xl bg-[#0095F6] hover:bg-[#1877F2] text-white text-sm font-semibold transition-colors"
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
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[85] flex items-center justify-center p-4" onClick={() => setShowClearConfirm(false)}>
          <div className="bg-light-surface dark:bg-[#262626] border border-light-border dark:border-[#363636] rounded-2xl max-w-sm w-full p-5 shadow-soft-lg space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-500/15 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-[#FF3040]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-light-main dark:text-white">Clear Chat?</h3>
                <p className="text-xs text-light-muted dark:text-[#A8A8A8] mt-1 leading-relaxed">
                  All messages with <strong>{participant.displayName}</strong> will be cleared from your view.
                </p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2.5 rounded-xl bg-light-received dark:bg-[#363636] text-xs font-semibold text-light-main dark:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => { clearChat(activeConversationId); setShowClearConfirm(false); onBack?.(); }}
                className="flex-1 py-2.5 rounded-xl bg-[#FF3040] hover:bg-rose-600 text-white text-xs font-semibold transition-colors"
              >
                Clear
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
