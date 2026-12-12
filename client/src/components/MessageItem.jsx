// client/src/components/MessageItem.jsx
import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Check, CheckCheck, Play, Pause,
  FileText, Download, Trash2, X, Maximize2,
  File, AlertCircle, Loader2, Mic, CornerUpLeft, Pencil, Ban,
  Phone, Video, PhoneMissed, PhoneIncoming, PhoneOutgoing
} from "lucide-react";
import Avatar from "./Avatar";
import MediaLightbox from "./MediaLightbox";
import LocationMessageBubble from "./LocationMessageBubble";
import { useChat } from "../context/ChatContext";
import { useBackClose } from "../hooks/useBackClose";
import { haptic } from "../utils/haptics";

const REACTIONS = ["❤️","😂","😍","😮","😢","👍","🙏","🔥","🎉","👎"];
const QUICK_REACTIONS = ["👍","❤️","😂","😮","😢","🙏"];

const FILE_ICONS = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOC",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLS",
  "text/plain": "TXT"
};

const formatBytes = (bytes) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const fmtTime = (s) => {
  if (!s || !isFinite(s) || isNaN(s)) return "0:00";
  const secs = Math.floor(s);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
};

const SPEEDS = [1, 1.5, 2];

const VoicePlayer = ({ message, isMe }) => {
  const audioRef = useRef(null);
  const [isPlaying,   setIsPlaying]   = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration,    setDuration]    = useState(
    typeof message.voiceDuration === "number" ? message.voiceDuration : 0
  );
  const [speedIdx, setSpeedIdx] = useState(0);  // index into SPEEDS
  const speed = SPEEDS[speedIdx];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime  = () => setCurrentTime(audio.currentTime);
    const onLoad  = () => { if (isFinite(audio.duration)) setDuration(audio.duration); };
    const onEnded = () => { setIsPlaying(false); setCurrentTime(0); };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onLoad);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onLoad);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  // Apply speed change without restarting — preserves current position
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.playbackRate = speed;
  }, [speed]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) { audio.pause(); setIsPlaying(false); }
    else           { audio.play().then(() => setIsPlaying(true)).catch(() => {}); }
  };

  const seek = (e) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect    = e.currentTarget.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const pct     = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    audio.currentTime = pct * duration;
    setCurrentTime(audio.currentTime);
  };

  const cycleSpeed = (e) => {
    e.stopPropagation();
    setSpeedIdx((i) => (i + 1) % SPEEDS.length);
  };

  const pct = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="flex items-center gap-3 py-1 min-w-[200px]">
      <audio ref={audioRef} src={message.mediaUrl} preload="metadata" />
      <button
        type="button"
        onClick={toggle}
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
          isMe
            ? "bg-white/20 hover:bg-white/30 text-white"
            : "bg-primary/10 dark:bg-primary/20 text-primary dark:text-secondary hover:bg-primary/20"
        }`}
      >
        {isPlaying
          ? <Pause className="w-4 h-4 fill-current" />
          : <Play  className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      <div className="flex-1 space-y-1 min-w-0">
        {/* Seek bar */}
        <div
          className={`h-1.5 rounded-full cursor-pointer overflow-hidden ${isMe ? "bg-white/25" : "bg-primary/20 dark:bg-secondary/20"}`}
          onClick={seek}
          onTouchStart={seek}
        >
          <div
            className={`h-full rounded-full transition-all ${isMe ? "bg-white/80" : "bg-primary dark:bg-secondary"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {/* Animated waveform bars */}
        <div className="flex items-center gap-px h-4">
          {[40,65,30,85,95,45,60,75,35,90,50,70,80,40,60,30].map((h, i) => (
            <span
              key={i}
              className={`w-1 rounded-full ${
                isMe ? "bg-white/60" : "bg-primary/50 dark:bg-secondary/50"
              } ${isPlaying ? "animate-pulse" : ""}`}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>

      {/* Time */}
      <span className={`text-xs font-medium flex-shrink-0 ${isMe ? "text-white/80" : "text-light-muted dark:text-dark-muted"}`}>
        {fmtTime(isPlaying || currentTime > 0 ? currentTime : duration)}
      </span>

      {/* Speed toggle */}
      <button
        type="button"
        onClick={cycleSpeed}
        title="Playback speed"
        className={`text-[11px] font-bold px-1.5 py-0.5 rounded-lg flex-shrink-0 transition-all ${
          isMe
            ? speed !== 1 ? "bg-white/30 text-white" : "bg-white/15 text-white/70 hover:bg-white/25 hover:text-white"
            : speed !== 1 ? "bg-primary/20 text-primary dark:text-secondary" : "bg-transparent text-light-muted dark:text-dark-muted hover:bg-primary/10 hover:text-primary"
        }`}
      >
        {speed === 1 ? "1×" : `${speed}×`}
      </button>
    </div>
  );
};

// ── Call message bubble ───────────────────────────────────────────────────────
const fmtDuration = (s) => {
  if (!s || s < 1) return null;
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), sec = s % 60;
  return sec > 0 ? `${m}m ${sec}s` : `${m}m`;
};

const CallMessage = ({ message, isMe, onCallback }) => {
  const cd = message.callData || {};
  const isVideo   = cd.callType === "video";
  const isMissed  = cd.status === "missed" || cd.status === "declined";
  const isIncoming = !isMe; // from receiver's perspective

  let Icon, label, color;
  if (isMissed) {
    Icon  = PhoneMissed;
    color = "text-rose-400";
    label = cd.status === "declined" ? "Declined" : (isIncoming ? "Missed call" : "No answer");
  } else if (cd.status === "completed") {
    Icon  = isIncoming ? PhoneIncoming : PhoneOutgoing;
    color = "text-emerald-400";
    label = isIncoming ? "Incoming call" : "Outgoing call";
  } else {
    Icon  = Phone;
    color = "text-white/50";
    label = "Call";
  }

  const dur = fmtDuration(cd.duration);

  return (
    <div
      className={`flex items-center gap-3 py-1 pr-1 min-w-[180px] ${
        isMe ? "flex-row-reverse" : ""
      }`}
    >
      <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
        isMissed
          ? "bg-rose-500/20"
          : "bg-emerald-500/20"
      }`}>
        {isVideo
          ? <Video className={`w-4 h-4 ${color}`} />
          : <Icon className={`w-4 h-4 ${color}`} />}
      </div>
      <div className="flex-1">
        <p className={`text-xs font-semibold ${isMissed ? "text-rose-400" : "text-emerald-400"}`}>
          {label}
          {!isVideo && " · Voice"}
          {isVideo && " · Video"}
        </p>
        {dur && (
          <p className="text-[10px] text-white/40 mt-0.5">{dur}</p>
        )}
      </div>
    </div>
  );
};

const MessageItem = ({ message, isMe, participant, customBubbleColor }) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showAllReactions, setShowAllReactions] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text || "");
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [heartBurst, setHeartBurst] = useState(false);
  const [openPickerBelow, setOpenPickerBelow] = useState(false);
  const longPressTimer  = useRef(null);
  const swipeStartRef   = useRef(null);
  const swipeOffsetRef  = useRef(0);
  const swipeSnappedRef = useRef(false);
  const lastTapRef      = useRef(0);
  const pickerRef       = useRef(null);
  const pickerParentRef = useRef(null);
  const editTextareaRef = useRef(null);
  const { deleteMessage, editMessage, reactToMessage, activeConversationId, currentUser, setReplyingTo, stopLiveLocationTracking } = useChat();

  useBackClose(lightboxOpen, () => setLightboxOpen(false));
  useBackClose(showDeleteConfirm, () => setShowDeleteConfirm(false));
  useBackClose(showReactionPicker, () => { setShowReactionPicker(false); setShowAllReactions(false); });

  // Close picker on outside click/tap (mobile long-press state)
  useEffect(() => {
    if (!showReactionPicker) return;
    const handler = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setShowReactionPicker(false);
        setShowAllReactions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [showReactionPicker]);

  // Reset expanded state when pill hides
  useEffect(() => {
    if (!isHovered && !showReactionPicker) setShowAllReactions(false);
  }, [isHovered, showReactionPicker]);

  // Double-tap / double-click ❤️ reaction toggle (Insta touch feel)
  const triggerDoubleTapHeart = useCallback(() => {
    if (isEditing || message.deletedForEveryone || message.status === "sending") return;
    haptic.success();
    reactToMessage(activeConversationId, message.id, "❤️");
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 650);
  }, [isEditing, message.deletedForEveryone, message.status, message.id, activeConversationId, reactToMessage]);

  const updatePickerPlacement = useCallback(() => {
    const rect = pickerParentRef.current?.getBoundingClientRect();
    setOpenPickerBelow(Boolean(rect && rect.top < 175));
  }, []);

  // Mobile long-press + live swipe-right-to-reply + double-tap ❤️
  const handleTouchStart = useCallback((e) => {
    setIsHovered(false);
    swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, moved: false };
    swipeOffsetRef.current = 0;
    swipeSnappedRef.current = false;
    longPressTimer.current = setTimeout(() => {
      swipeStartRef.current = null;
      swipeOffsetRef.current = 0;
      setSwipeOffset(0);
      haptic.medium();
      updatePickerPlacement();
      setShowReactionPicker(true);
      setShowAllReactions(false);
    }, 450);
  }, [updatePickerPlacement]);

  const handleTouchMove = useCallback((e) => {
    if (!swipeStartRef.current) return;
    const dx = e.touches[0].clientX - swipeStartRef.current.x;
    const dy = Math.abs(e.touches[0].clientY - swipeStartRef.current.y);

    if (Math.abs(dx) > 8 || dy > 8) {
      clearTimeout(longPressTimer.current);
      swipeStartRef.current.moved = true;
    }
    if (dy > 20) {
      swipeStartRef.current = null;
      swipeOffsetRef.current = 0;
      setSwipeOffset(0);
      return;
    }
    if (dx > 6 && dx > dy * 1.2) {
      const next = Math.min(68, dx * 0.78);
      swipeOffsetRef.current = next;
      setSwipeOffset(next);
      if (next >= 42 && !swipeSnappedRef.current) {
        swipeSnappedRef.current = true;
        haptic.medium();
      } else if (next < 42 && swipeSnappedRef.current) {
        swipeSnappedRef.current = false;
      }
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    clearTimeout(longPressTimer.current);
    const start = swipeStartRef.current;
    const finalSwipe = swipeOffsetRef.current;
    swipeStartRef.current = null;
    swipeOffsetRef.current = 0;
    setSwipeOffset(0);

    if (finalSwipe >= 42) {
      setReplyingTo({
        messageId:   message.id,
        senderId:    message.senderId,
        senderName:  isMe ? (currentUser?.displayName || "You") : (participant?.displayName || "User"),
        content:     message.text    || "",
        messageType: message.type    || "text",
        mediaUrl:    message.mediaUrl || null
      });
      return;
    }

    if (start && !start.moved) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        triggerDoubleTapHeart();
      } else {
        lastTapRef.current = now;
      }
    }
  }, [setReplyingTo, message, isMe, currentUser, participant, triggerDoubleTapHeart]);

  const handleReact = useCallback((emoji) => {
    haptic.light();
    reactToMessage(activeConversationId, message.id, emoji);
    setShowReactionPicker(false);
    setShowAllReactions(false);
  }, [reactToMessage, activeConversationId, message.id]);

  const scrollToMessage = (messageId) => {
    if (!messageId) return;
    const el = document.querySelector(`[data-message-id="${messageId}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.animate(
      [{ backgroundColor: "rgba(99,102,241,0.25)" }, { backgroundColor: "transparent" }],
      { duration: 1200, easing: "ease-out" }
    );
  };

  // Edit handlers
  const handleStartEdit = useCallback(() => {
    setEditText(message.text || "");
    setIsEditing(true);
  }, [message.text]);

  const handleSaveEdit = useCallback(() => {
    const trimmed = editText.trim();
    if (!trimmed || trimmed === message.text) { setIsEditing(false); return; }
    editMessage(activeConversationId, message.id, trimmed);
    setIsEditing(false);
  }, [editText, message.text, message.id, editMessage, activeConversationId]);

  const handleCancelEdit = useCallback(() => {
    setEditText(message.text || "");
    setIsEditing(false);
  }, [message.text]);

  const handleEditKeyDown = (e) => {
    if (e.key === "Escape") { handleCancelEdit(); return; }
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSaveEdit(); }
  };

  // Auto-resize + focus edit textarea
  useEffect(() => {
    if (!isEditing || !editTextareaRef.current) return;
    const el = editTextareaRef.current;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing || !editTextareaRef.current) return;
    const el = editTextareaRef.current;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, [editText, isEditing]);

  // Group reactions: { "❤️": ["uid1","uid2"], ... }
  const grouped = (message.reactions || []).reduce((acc, r) => {
    acc[r.emoji] = acc[r.emoji] || [];
    acc[r.emoji].push(r.userId);
    return acc;
  }, {});
  const myReaction = (message.reactions || []).find(r => r.userId === currentUser?.id)?.emoji;

  const handleDelete = (deleteForEveryone = false) => {
    haptic.heavy();
    deleteMessage(activeConversationId, message.id, deleteForEveryone);
    setShowDeleteConfirm(false);
  };

  const isSending = message.status === "sending";

  // ── Call message (distinct timeline entry) ────────────────────────────────
  if (message.type === "call") {
    return (
      <div
        className="flex justify-center my-3"
        data-message-id={message.id}
      >
        <div className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl max-w-[280px] shadow-soft-sm ${
          isMe
            ? "text-white rounded-br-sm"
            : "bg-[#EEEEF3] dark:bg-[#303648] text-[#292B35] dark:text-[#F5F5FA] rounded-bl-sm"
        }`}
          style={{ backgroundColor: isMe ? (customBubbleColor || "#50638F") : undefined }}
        >
          <CallMessage message={message} isMe={isMe} />
          <span className={`text-[10px] flex-shrink-0 self-end mb-0.5 ${
            isMe ? "text-white/60" : "text-light-muted dark:text-dark-muted"
          }`}>
            {message.timestamp}
          </span>
        </div>
      </div>
    );
  }

  // ── Deleted-for-everyone placeholder (WhatsApp-style) ─────────────────────
  if (message.deletedForEveryone) {
    return (
      <div className={`flex items-end gap-2 my-2.5 ${isMe ? "justify-end" : "justify-start"}`} data-message-id={message.id}>
        {!isMe && (
          <Avatar src={participant?.avatar} alt={participant?.displayName} size={32} className="mb-1" />
        )}
        <div className={`max-w-[85%] sm:max-w-[70%] md:max-w-[60%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
          <div className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs italic select-none ${
            isMe
              ? "text-white/55 border border-white/15 rounded-br-sm"
              : "bg-[#EEEEF3] dark:bg-[#303648] text-[#292B35]/55 dark:text-[#F5F5FA]/55 rounded-bl-sm"
          }`} style={{ backgroundColor: isMe ? "rgba(80,99,143,0.45)" : undefined }}>
            <Ban className="w-3.5 h-3.5 flex-shrink-0 opacity-70" />
            <span>{isMe ? "You deleted this message" : "This message was deleted"}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-end gap-2 my-2.5 relative group animate-bubble-pop ${isMe ? "justify-end" : "justify-start"}`} data-message-id={message.id}>
      {/* Live swipe-to-reply feedback indicator */}
      {swipeOffset > 8 && (
        <div
          className="absolute left-1 top-1/2 w-8 h-8 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-primary dark:text-secondary flex items-center justify-center pointer-events-none shadow-soft-sm"
          style={{
            opacity: Math.min(1, swipeOffset / 42),
            transform: `translateY(-50%) scale(${Math.min(1, 0.65 + swipeOffset / 90)})`
          }}
        >
          <CornerUpLeft className="w-4 h-4" />
        </div>
      )}

      {/* Participant Avatar for incoming messages */}
      {!isMe && (
        <Avatar
          src={participant?.avatar}
          alt={participant?.displayName}
          size={32}
          className="mb-1"
        />
      )}

      <div
        className={`max-w-[85%] sm:max-w-[70%] md:max-w-[60%] flex flex-col ${isMe ? "items-end" : "items-start"}`}
        style={{
          transform: swipeOffset ? `translateX(${swipeOffset}px)` : undefined,
          transition: swipeOffset ? "none" : "transform 180ms ease-out"
        }}
      >
        {/* The Message Bubble */}
        <div
          ref={pickerParentRef}
          className="relative"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse" && window.matchMedia?.("(hover: hover)")?.matches) {
              updatePickerPlacement();
              setIsHovered(true);
            }
          }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setIsHovered(false); }}
          onDoubleClick={triggerDoubleTapHeart}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchMove={handleTouchMove}
        >
          {/* Floating ❤️ heart burst on double tap */}
          {heartBurst && (
            <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none animate-heart-pop">
              <span className="text-3xl drop-shadow-lg">❤️</span>
            </div>
          )}

          {/* Emoji reaction picker — floats above/below bubble on mouse hover / mobile long-press */}
          <div
            ref={pickerRef}
            className={`absolute z-30 ${openPickerBelow ? "top-full mt-2" : "bottom-full mb-2"} ${isMe ? "right-0" : "left-0"} transition-opacity duration-150 ${
              !isEditing && (isHovered || showReactionPicker)
                ? "opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none"
            }`}
          >
            <div className="flex flex-col gap-1.5 items-stretch">
              <div className="flex items-center gap-0.5 px-2 py-1.5 rounded-full bg-[#2a3942] dark:bg-[#1f2c34] shadow-xl border border-white/10">
                {(showAllReactions ? REACTIONS : QUICK_REACTIONS).map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleReact(emoji); }}
                    className={`text-xl w-9 h-9 flex items-center justify-center rounded-full transition-all duration-150 hover:scale-125 hover:bg-white/15 ${
                      myReaction === emoji ? "bg-white/20 scale-110" : ""
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setShowAllReactions((v) => !v); }}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-bold transition-all"
                  title={showAllReactions ? "Show less" : "More reactions"}
                >
                  {showAllReactions ? "✕" : "+"}
                </button>
              </div>

              {/* Mobile long-press quick actions (Reply / Edit / Unsend) */}
              {showReactionPicker && (
                <div className={`flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-[#2a3942] dark:bg-[#1f2c34] border border-white/10 shadow-xl text-xs font-semibold text-white ${isMe ? "self-end" : "self-start"}`}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setReplyingTo({
                        messageId:   message.id,
                        senderId:    message.senderId,
                        senderName:  isMe ? (currentUser?.displayName || "You") : (participant?.displayName || "User"),
                        content:     message.text    || "",
                        messageType: message.type    || "text",
                        mediaUrl:    message.mediaUrl || null
                      });
                      setShowReactionPicker(false);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-white/10"
                  >
                    <CornerUpLeft className="w-3.5 h-3.5" /> Reply
                  </button>
                  {isMe && (!message.type || message.type === "text") && !isSending && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setShowReactionPicker(false); handleStartEdit(); }}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-white/10"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                  )}
                  {!isSending && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setShowReactionPicker(false); setShowDeleteConfirm(true); }}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-400 hover:bg-rose-500/15"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Side action bar: reply + edit + delete — appears beside bubble on desktop hover */}
          {!isEditing && (
            <div
              className={`hidden md:flex absolute top-1 items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-20 ${
                isMe ? "right-full mr-1.5" : "left-full ml-1.5"
              }`}
            >
              <button
                type="button"
                onClick={() => setReplyingTo({
                  messageId:   message.id,
                  senderId:    message.senderId,
                  senderName:  isMe ? (currentUser?.displayName || "You") : (participant?.displayName || "User"),
                  content:     message.text    || "",
                  messageType: message.type    || "text",
                  mediaUrl:    message.mediaUrl || null
                })}
                className="p-1.5 rounded-lg bg-light-surface/90 dark:bg-dark-surface/90 text-light-muted dark:text-dark-muted hover:text-primary hover:bg-primary/10 dark:hover:bg-primary/20 shadow-soft-sm transition-colors"
                title="Reply"
              >
                <CornerUpLeft className="w-3.5 h-3.5" />
              </button>
              {isMe && (!message.type || message.type === "text") && !isSending && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="p-1.5 rounded-lg bg-light-surface/90 dark:bg-dark-surface/90 text-light-muted dark:text-dark-muted hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 shadow-soft-sm transition-colors"
                  title="Edit message"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {!isSending && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-1.5 rounded-lg bg-light-surface/90 dark:bg-dark-surface/90 text-light-muted dark:text-dark-muted hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 shadow-soft-sm transition-colors"
                  title="Delete message"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          <div
            className={`px-4 py-2.5 rounded-2xl shadow-soft-sm text-sm relative transition-all select-none ${
              isSending ? "opacity-95" : ""
            } ${
              isMe
                ? "text-white rounded-br-sm"
                : "bg-[#EEEEF3] dark:bg-[#303648] text-[#292B35] dark:text-[#F5F5FA] rounded-bl-sm"
            }`}
            style={{ backgroundColor: isMe ? (customBubbleColor || "#50638F") : undefined }}
          >
            {/* ── Quoted reply preview ─────────────────────────────────── */}
            {message.replyTo && (
              <div
                onClick={(e) => { e.stopPropagation(); scrollToMessage(message.replyTo.messageId); }}
                className={`mb-2 cursor-pointer rounded-xl px-3 py-2 border-l-[3px] transition-colors min-w-[180px] ${
                  isMe
                    ? "bg-white/25 border-white/90 hover:bg-white/35"
                    : "bg-primary/10 dark:bg-primary/20 border-primary hover:bg-primary/15 dark:hover:bg-primary/28"
                }`}
              >
                <p className={`text-[11px] font-bold leading-tight truncate ${
                  isMe ? "text-white" : "text-primary dark:text-secondary"
                }`}>
                  {message.replyTo.senderId === currentUser?.id ? "You" : message.replyTo.senderName}
                </p>
                <p className={`text-xs truncate mt-0.5 leading-tight ${
                  isMe ? "text-white/75" : "text-light-muted dark:text-dark-muted"
                }`}>
                  {message.replyTo.messageType === "image"    ? "📷 Photo"
                   : message.replyTo.messageType === "video"    ? "🎬 Video"
                   : message.replyTo.messageType === "voice"    ? "🎤 Voice"
                   : message.replyTo.messageType === "file"     ? "📎 Document"
                   : message.replyTo.messageType === "location" ? "📍 Location"
                   : (message.replyTo.content?.length > 70
                       ? message.replyTo.content.slice(0, 70) + "…"
                       : message.replyTo.content) || ""}
                </p>
              </div>
            )}

            {/* ── Image Message ───────────────────────────────────────── */}
            {message.type === "image" && (
              <div className="space-y-2 mb-1">
                <div
                  className="relative overflow-hidden rounded-xl cursor-pointer group/img"
                  onClick={() => !imgError && setLightboxOpen(true)}
                >
                  {!imgLoaded && !imgError && (
                    <div className="w-56 h-40 flex items-center justify-center bg-black/10 rounded-xl">
                      <Loader2 className="w-6 h-6 animate-spin text-white/60" />
                    </div>
                  )}
                  {imgError ? (
                    <div className="w-56 h-32 flex flex-col items-center justify-center gap-2 bg-black/10 rounded-xl">
                      <AlertCircle className="w-6 h-6 text-white/60" />
                      <span className="text-xs text-white/60">Image unavailable</span>
                    </div>
                  ) : (
                    <img
                      src={message.mediaUrl}
                      alt={message.originalFileName || "Shared image"}
                      onLoad={() => setImgLoaded(true)}
                      onError={() => setImgError(true)}
                      className={`max-w-xs max-h-72 w-full object-cover rounded-xl transition-all duration-200 group-hover/img:brightness-90 ${
                        imgLoaded ? "opacity-100" : "opacity-0 absolute inset-0"
                      }`}
                    />
                  )}
                  {imgLoaded && !imgError && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity">
                      <div className="p-2 rounded-full bg-black/40 text-white">
                        <Maximize2 className="w-5 h-5" />
                      </div>
                    </div>
                  )}
                </div>
                {message.text && (
                  <p className="text-sm pt-1 leading-relaxed">{message.text}</p>
                )}
              </div>
            )}

            {/* ── Video Message ───────────────────────────────────────── */}
            {message.type === "video" && (
              <div className="space-y-2 mb-1">
                <div className="overflow-hidden rounded-xl max-w-xs">
                  <video
                    src={message.mediaUrl}
                    controls
                    preload="metadata"
                    className="w-full max-h-56 rounded-xl bg-black/20"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Your browser does not support this video format.
                  </video>
                </div>
                {message.text && (
                  <p className="text-sm pt-1 leading-relaxed">{message.text}</p>
                )}
              </div>
            )}

            {/* ── Voice Note Message ──────────────────────────────────── */}
            {message.type === "voice" && (
              <VoicePlayer message={message} isMe={isMe} />
            )}

            {/* ── File / Document Message ─────────────────────────────── */}
            {message.type === "file" || message.type === "document" ? (
              <div className="space-y-2 py-1">
                <div
                  className={`flex items-center gap-3 p-2.5 rounded-xl border ${
                    isMe
                      ? "bg-white/10 border-white/20"
                      : "bg-light-surface/60 dark:bg-dark-surface/60 border-light-border/60 dark:border-dark-border/60"
                  }`}
                >
                  <div className={`p-2 rounded-lg flex-shrink-0 ${isMe ? "bg-white/20" : "bg-primary/10 text-primary dark:text-secondary"}`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="font-semibold text-xs truncate">
                      {message.originalFileName || message.fileName || "Document"}
                    </p>
                    <p className={`text-[10px] mt-0.5 ${isMe ? "text-white/70" : "text-light-muted dark:text-dark-muted"}`}>
                      {FILE_ICONS[message.mimeType] || "FILE"}
                      {message.fileSize ? ` · ${formatBytes(message.fileSize)}` : ""}
                    </p>
                  </div>
                  {message.mediaUrl && (
                    <a
                      href={message.mediaUrl}
                      download={message.originalFileName || message.fileName || "document"}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className={`p-1.5 rounded-lg flex-shrink-0 ${
                        isMe ? "hover:bg-white/20" : "hover:bg-black/5 dark:hover:bg-white/5"
                      }`}
                      title="Download file"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                </div>
                {message.text && <p className="text-sm pt-0.5">{message.text}</p>}
              </div>
            ) : null}

            {/* ── Location Message ────────────────────────────────────── */}
            {message.type === "location" && (
              <LocationMessageBubble
                message={message}
                isMe={isMe}
                conversationId={message.conversationId || activeConversationId}
                onStop={stopLiveLocationTracking}
              />
            )}

            {/* ── Plain Text Message ──────────────────────────────────── */}
            {(!message.type || message.type === "text") && (
              isEditing ? (
                <div>
                  <textarea
                    ref={editTextareaRef}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={handleEditKeyDown}
                    className={`w-full bg-transparent resize-none focus:outline-none text-sm leading-relaxed ${
                      isMe ? "text-white placeholder:text-white/40" : "text-[#292B35] dark:text-[#F5F5FA]"
                    }`}
                    style={{ minHeight: "24px", minWidth: "180px" }}
                  />
                  <div className="flex items-center justify-end gap-2 mt-2">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className={`text-xs px-2 py-0.5 rounded-lg transition-colors ${
                        isMe ? "text-white/60 hover:text-white hover:bg-white/10" : "text-light-muted hover:text-light-main hover:bg-black/5 dark:hover:bg-white/5"
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      disabled={!editText.trim() || editText.trim() === message.text}
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-lg transition-colors disabled:opacity-40 ${
                        isMe ? "bg-white/20 hover:bg-white/30 text-white" : "bg-primary/15 hover:bg-primary/25 text-primary dark:text-secondary"
                      }`}
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <p className="leading-relaxed whitespace-pre-wrap break-words">{message.text}</p>
              )
            )}

            {/* Timestamp + status */}
            <div
              className={`flex items-center justify-end gap-1 mt-1 text-[10px] select-none ${
                isMe ? "text-white/75" : "text-light-muted dark:text-dark-muted"
              }`}
            >
              {isSending && <Loader2 className="w-3 h-3 animate-spin" />}
              {message.editedAt && <span className="italic opacity-60">edited</span>}
              <span>{message.timestamp}</span>
              {isMe && !isSending && (
                <span>
                  {message.status === "read" ? (
                    <CheckCheck className="w-3.5 h-3.5 text-secondary" />
                  ) : message.status === "delivered" ? (
                    <CheckCheck className="w-3.5 h-3.5 text-white/60" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-white/60" />
                  )}
                </span>
              )}
            </div>
          </div>

        </div>

        {/* Reaction bar */}
        {Object.keys(grouped).length > 0 && (
          <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? "justify-end" : "justify-start"}`}>
            {Object.entries(grouped).map(([emoji, userIds]) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleReact(emoji)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border transition-all hover:scale-105 ${
                  myReaction === emoji
                    ? "bg-primary/15 border-primary/40 text-primary dark:text-secondary"
                    : "bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:border-primary/40"
                }`}
                title={myReaction === emoji ? "Remove reaction" : "React"}
              >
                <span>{emoji}</span>
                {userIds.length > 1 && <span>{userIds.length}</span>}
              </button>
            ))}
          </div>
        )}

        {/* Delete sheet (portaled to body so composer never intercepts taps) */}
        {showDeleteConfirm && createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <div
              className="w-full max-w-xs rounded-2xl bg-light-surface dark:bg-[#1e2535] shadow-2xl overflow-hidden animate-android-sheet"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Message preview */}
              <div className="px-5 pt-5 pb-4 border-b border-light-border/60 dark:border-dark-border/40">
                <p className="text-sm font-bold text-light-main dark:text-dark-main">Delete message?</p>
                <p className="text-xs text-light-muted dark:text-dark-muted mt-1 line-clamp-2">
                  {message.text
                    || (message.type === "image"  ? "📷 Photo"
                       : message.type === "video"  ? "🎬 Video"
                       : message.type === "voice"  ? "🎤 Voice message"
                       : "📎 File")}
                </p>
              </div>

              {/* Options */}
              <div className="px-4 py-4 space-y-2.5">
                {isMe && !isSending && (
                  <button
                    type="button"
                    onClick={() => handleDelete(true)}
                    className="w-full py-3.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-600 active:bg-rose-700 text-white text-sm font-semibold transition-colors"
                  >
                    Delete for everyone
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(false)}
                  className="w-full py-3.5 px-4 rounded-xl bg-light-bg dark:bg-dark-bg hover:bg-light-border/60 dark:hover:bg-dark-border/60 text-light-main dark:text-dark-main text-sm font-semibold transition-colors"
                >
                  Delete for me
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="w-full py-3 px-4 rounded-xl text-light-muted dark:text-dark-muted text-sm font-medium hover:bg-light-bg dark:hover:bg-dark-bg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>

      {/* Full-screen lightbox */}
      {lightboxOpen && (
        <MediaLightbox
          src={message.mediaUrl}
          type={message.type === "video" ? "video" : "image"}
          fileName={message.originalFileName || message.fileName}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
};

export default MessageItem;
