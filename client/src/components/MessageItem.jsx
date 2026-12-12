// client/src/components/MessageItem.jsx
import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Check, CheckCheck, Play, Pause,
  FileText, Download, Trash2, X, Maximize2,
  AlertCircle, Loader2, CornerUpLeft, Pencil, Ban,
  Phone, Video, PhoneMissed, PhoneIncoming, PhoneOutgoing
} from "lucide-react";
import Avatar from "./Avatar";
import MediaLightbox from "./MediaLightbox";
import LocationMessageBubble from "./LocationMessageBubble";
import { useChat } from "../context/ChatContext";
import { useBackClose } from "../hooks/useBackClose";

const REACTIONS = ["❤️","😂","😮","😢","🙏","🔥","👍","😍","🎉","👎"];
const QUICK_REACTIONS = ["❤️","😂","😮","😢","🙏","👍"];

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
  const [speedIdx, setSpeedIdx] = useState(0);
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
            : "bg-[#0095F6]/15 text-[#0095F6] hover:bg-[#0095F6]/25"
        }`}
      >
        {isPlaying
          ? <Pause className="w-4 h-4 fill-current" />
          : <Play  className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      <div className="flex-1 space-y-1 min-w-0">
        <div
          className={`h-1.5 rounded-full cursor-pointer overflow-hidden ${isMe ? "bg-white/25" : "bg-black/15 dark:bg-white/15"}`}
          onClick={seek}
          onTouchStart={seek}
        >
          <div
            className={`h-full rounded-full transition-all ${isMe ? "bg-white/90" : "bg-[#0095F6]"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center gap-px h-4">
          {[40,65,30,85,95,45,60,75,35,90,50,70,80,40,60,30].map((h, i) => (
            <span
              key={i}
              className={`w-1 rounded-full ${
                isMe ? "bg-white/60" : "bg-light-muted/50 dark:bg-white/40"
              } ${isPlaying ? "animate-pulse" : ""}`}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>

      <span className={`text-xs font-medium flex-shrink-0 ${isMe ? "text-white/85" : "text-light-muted dark:text-[#A8A8A8]"}`}>
        {fmtTime(isPlaying || currentTime > 0 ? currentTime : duration)}
      </span>

      <button
        type="button"
        onClick={cycleSpeed}
        title="Playback speed"
        className={`text-[11px] font-bold px-1.5 py-0.5 rounded-lg flex-shrink-0 transition-all ${
          isMe
            ? speed !== 1 ? "bg-white/30 text-white" : "bg-white/15 text-white/80 hover:bg-white/25 hover:text-white"
            : speed !== 1 ? "bg-[#0095F6]/20 text-[#0095F6]" : "bg-transparent text-light-muted dark:text-[#A8A8A8] hover:bg-black/5 dark:hover:bg-white/10"
        }`}
      >
        {speed === 1 ? "1×" : `${speed}×`}
      </button>
    </div>
  );
};

const fmtDuration = (s) => {
  if (!s || s < 1) return null;
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), sec = s % 60;
  return sec > 0 ? `${m}m ${sec}s` : `${m}m`;
};

const CallMessage = ({ message, isMe }) => {
  const cd = message.callData || {};
  const isVideo   = cd.callType === "video";
  const isMissed  = cd.status === "missed" || cd.status === "declined";
  const isIncoming = !isMe;

  let Icon, label, color;
  if (isMissed) {
    Icon  = PhoneMissed;
    color = "text-[#FF3040]";
    label = cd.status === "declined" ? "Declined" : (isIncoming ? "Missed call" : "No answer");
  } else if (cd.status === "completed") {
    Icon  = isIncoming ? PhoneIncoming : PhoneOutgoing;
    color = "text-[#1CD14F]";
    label = isIncoming ? "Incoming call" : "Outgoing call";
  } else {
    Icon  = Phone;
    color = "text-white/60";
    label = "Call";
  }

  const dur = fmtDuration(cd.duration);

  return (
    <div className={`flex items-center gap-3 py-0.5 pr-1 min-w-[175px] ${isMe ? "flex-row-reverse" : ""}`}>
      <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
        isMissed ? "bg-rose-500/20" : "bg-emerald-500/20"
      }`}>
        {isVideo ? <Video className={`w-4 h-4 ${color}`} /> : <Icon className={`w-4 h-4 ${color}`} />}
      </div>
      <div className="flex-1">
        <p className={`text-xs font-semibold ${isMissed ? "text-[#FF3040]" : isMe ? "text-white" : "text-[#1CD14F]"}`}>
          {label} · {isVideo ? "Video" : "Voice"}
        </p>
        {dur && <p className={`text-[10px] mt-0.5 ${isMe ? "text-white/70" : "text-light-muted dark:text-[#A8A8A8]"}`}>{dur}</p>}
      </div>
    </div>
  );
};

const MessageItem = ({
  message,
  isMe,
  participant,
  customBubbleColor,
  isFirstInGroup = true,
  isLastInGroup = true,
  showSeenLabel = false
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showAllReactions, setShowAllReactions] = useState(false);
  const [isMouseHovered, setIsMouseHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text || "");
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [heartBurst, setHeartBurst] = useState(false);
  const [openPickerBelow, setOpenPickerBelow] = useState(false);

  const longPressTimer  = useRef(null);
  const swipeStartRef   = useRef(null);
  const swipeOffsetRef  = useRef(0);
  const lastTapRef      = useRef(0);
  const pickerRef       = useRef(null);
  const pickerParentRef = useRef(null);
  const editTextareaRef = useRef(null);

  const { deleteMessage, editMessage, reactToMessage, activeConversationId, currentUser, setReplyingTo, stopLiveLocationTracking } = useChat();

  useBackClose(lightboxOpen, () => setLightboxOpen(false));
  useBackClose(showDeleteConfirm, () => setShowDeleteConfirm(false));
  useBackClose(showReactionPicker, () => { setShowReactionPicker(false); setShowAllReactions(false); });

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

  useEffect(() => {
    if (!isMouseHovered && !showReactionPicker) setShowAllReactions(false);
  }, [isMouseHovered, showReactionPicker]);

  const handleReact = useCallback((emoji) => {
    reactToMessage(activeConversationId, message.id, emoji);
    setShowReactionPicker(false);
    setShowAllReactions(false);
  }, [reactToMessage, activeConversationId, message.id]);

  // Double-tap / double-click to heart ❤️ (classic Instagram DM gesture)
  const triggerDoubleTapHeart = useCallback(() => {
    if (isEditing || message.deletedForEveryone || message.status === "sending") return;
    reactToMessage(activeConversationId, message.id, "❤️");
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 650);
  }, [isEditing, message.deletedForEveryone, message.status, message.id, activeConversationId, reactToMessage]);

  const updatePickerPlacement = useCallback(() => {
    const rect = pickerParentRef.current?.getBoundingClientRect();
    setOpenPickerBelow(Boolean(rect && rect.top < 175));
  }, []);

  // Mobile long-press + live swipe-right-to-reply + double-tap
  const handleTouchStart = useCallback((e) => {
    swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, moved: false };
    swipeOffsetRef.current = 0;
    longPressTimer.current = setTimeout(() => {
      swipeStartRef.current = null;
      swipeOffsetRef.current = 0;
      setSwipeOffset(0);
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
    }
  }, []);

  const handleTouchEnd = useCallback((e) => {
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

    // Double-tap check when user tapped without swiping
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

  const scrollToMessage = (messageId) => {
    if (!messageId) return;
    const el = document.querySelector(`[data-message-id="${messageId}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.animate(
      [{ backgroundColor: "rgba(0,149,246,0.28)" }, { backgroundColor: "transparent" }],
      { duration: 1200, easing: "ease-out" }
    );
  };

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

  const grouped = (message.reactions || []).reduce((acc, r) => {
    acc[r.emoji] = acc[r.emoji] || [];
    acc[r.emoji].push(r.userId);
    return acc;
  }, {});
  const myReaction = (message.reactions || []).find(r => r.userId === currentUser?.id)?.emoji;
  const hasReactions = Object.keys(grouped).length > 0;

  const handleDelete = (deleteForEveryone = false) => {
    deleteMessage(activeConversationId, message.id, deleteForEveryone);
    setShowDeleteConfirm(false);
  };

  const isSending = message.status === "sending";

  // ── Call message ───────────────────────────────────────────────────────────
  if (message.type === "call") {
    return (
      <div className="flex justify-center my-3" data-message-id={message.id}>
        <div
          className={`flex items-center gap-3 px-4 py-2.5 rounded-[22px] max-w-[280px] ${
            isMe ? "text-white" : "bg-[#EFEFEF] dark:bg-[#262626] text-light-main dark:text-[#F5F5F5]"
          }`}
          style={{ background: isMe ? (customBubbleColor || "linear-gradient(135deg, #5B51D8 0%, #833AB4 52%, #C13584 100%)") : undefined }}
        >
          <CallMessage message={message} isMe={isMe} />
          <span className={`text-[10px] flex-shrink-0 self-end mb-0.5 ${isMe ? "text-white/75" : "text-light-muted dark:text-[#A8A8A8]"}`}>
            {message.timestamp}
          </span>
        </div>
      </div>
    );
  }

  // ── Unsent placeholder ─────────────────────────────────────────────────────
  if (message.deletedForEveryone) {
    return (
      <div className={`flex items-end gap-2 ${isFirstInGroup ? "mt-3" : "mt-0.5"} ${isMe ? "justify-end" : "justify-start"}`} data-message-id={message.id}>
        {!isMe && (
          isLastInGroup
            ? <Avatar src={participant?.avatar} alt={participant?.displayName} size={28} />
            : <div className="w-7 flex-shrink-0" />
        )}
        <div className={`max-w-[82%] sm:max-w-[70%] md:max-w-[60%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-[22px] text-xs italic select-none border ${
            isMe
              ? "bg-transparent border-light-border dark:border-[#363636] text-light-muted dark:text-[#A8A8A8]"
              : "bg-[#EFEFEF] dark:bg-[#262626] border-transparent text-light-muted dark:text-[#A8A8A8]"
          }`}>
            <Ban className="w-3.5 h-3.5 flex-shrink-0 opacity-70" />
            <span>{isMe ? "You unsent a message" : "Message unsent"}</span>
          </div>
        </div>
      </div>
    );
  }

  // Instagram-style grouped bubble corner shaping
  const bubbleCorners = isMe
    ? `${isFirstInGroup ? "rounded-tr-[22px]" : "rounded-tr-[6px]"} ${isLastInGroup ? "rounded-br-[22px]" : "rounded-br-[6px]"} rounded-l-[22px]`
    : `${isFirstInGroup ? "rounded-tl-[22px]" : "rounded-tl-[6px]"} ${isLastInGroup ? "rounded-bl-[22px]" : "rounded-bl-[6px]"} rounded-r-[22px]`;

  return (
    <div
      className={`flex flex-col ${isFirstInGroup ? "mt-3" : "mt-0.5"} ${hasReactions ? "mb-2.5" : ""} group`}
      data-message-id={message.id}
    >
      <div className={`flex items-end gap-2 relative ${isMe ? "justify-end" : "justify-start"}`}>
        {/* Swipe-to-reply visual indicator behind sliding bubble */}
        {swipeOffset > 8 && (
          <div
            className="absolute left-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#262626] text-white flex items-center justify-center pointer-events-none transition-transform"
            style={{
              opacity: Math.min(1, swipeOffset / 45),
              transform: `translateY(-50%) scale(${Math.min(1, 0.6 + swipeOffset / 90)})`
            }}
          >
            <CornerUpLeft className="w-4 h-4" />
          </div>
        )}

        {/* Participant Avatar only on last message in consecutive group */}
        {!isMe && (
          isLastInGroup
            ? <Avatar src={participant?.avatar} alt={participant?.displayName} size={28} />
            : <div className="w-7 flex-shrink-0" />
        )}

        <div
          className={`max-w-[80%] sm:max-w-[68%] md:max-w-[58%] flex flex-col ${isMe ? "items-end" : "items-start"}`}
          style={{
            transform: swipeOffset ? `translateX(${swipeOffset}px)` : undefined,
            transition: swipeOffset ? "none" : "transform 180ms ease-out"
          }}
        >
          <div
            ref={pickerParentRef}
            className="relative"
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") {
                updatePickerPlacement();
                setIsMouseHovered(true);
              }
            }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setIsMouseHovered(false); }}
            onDoubleClick={triggerDoubleTapHeart}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchMove={handleTouchMove}
          >
            {/* Heart burst animation on double tap */}
            {heartBurst && (
              <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none animate-ping">
                <span className="text-3xl drop-shadow-lg">❤️</span>
              </div>
            )}

            {/* Reaction picker: mouse hover (desktop) OR explicit long-press (mobile) */}
            <div
              ref={pickerRef}
              className={`absolute z-30 ${openPickerBelow ? "top-full mt-2" : "bottom-full mb-2"} ${isMe ? "right-0" : "left-0"} transition-opacity duration-150 ${
                !isEditing && (isMouseHovered || showReactionPicker)
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none"
              }`}
            >
              <div className="flex flex-col gap-1.5 items-stretch">
                <div className="flex items-center gap-0.5 px-2 py-1.5 rounded-full bg-[#262626] shadow-xl border border-white/10">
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
                  <div className={`flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-[#1C1C1E] border border-[#363636] shadow-xl text-xs font-semibold text-white ${isMe ? "self-end" : "self-start"}`}>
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
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[#FF3040] hover:bg-rose-500/15"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Unsend
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Desktop side action bar */}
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
                  className="p-1.5 rounded-full bg-light-surface dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8] hover:text-[#0095F6] shadow-soft-sm transition-colors"
                  title="Reply"
                >
                  <CornerUpLeft className="w-3.5 h-3.5" />
                </button>
                {isMe && (!message.type || message.type === "text") && !isSending && (
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    className="p-1.5 rounded-full bg-light-surface dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8] hover:text-amber-400 shadow-soft-sm transition-colors"
                    title="Edit message"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
                {!isSending && (
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="p-1.5 rounded-full bg-light-surface dark:bg-[#262626] text-light-muted dark:text-[#A8A8A8] hover:text-[#FF3040] shadow-soft-sm transition-colors"
                    title="Delete message"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Bubble */}
            <div
              className={`px-3.5 py-2 ${bubbleCorners} text-[14.5px] relative transition-all select-none ${
                isSending ? "opacity-95" : ""
              } ${
                isMe
                  ? "text-white"
                  : "bg-[#EFEFEF] dark:bg-[#262626] text-light-main dark:text-[#F5F5F5]"
              }`}
              style={{
                background: isMe
                  ? (customBubbleColor || "linear-gradient(135deg, #5B51D8 0%, #833AB4 52%, #C13584 100%)")
                  : undefined
              }}
            >
              {/* Quoted reply preview */}
              {message.replyTo && (
                <div
                  onClick={(e) => { e.stopPropagation(); scrollToMessage(message.replyTo.messageId); }}
                  className={`mb-2 cursor-pointer rounded-xl px-3 py-1.5 border-l-[3px] transition-colors min-w-[160px] ${
                    isMe
                      ? "bg-black/20 border-white/80 hover:bg-black/30"
                      : "bg-black/5 dark:bg-[#121212] border-[#0095F6] hover:bg-black/10"
                  }`}
                >
                  <p className={`text-[11px] font-bold leading-tight truncate ${
                    isMe ? "text-white" : "text-[#0095F6]"
                  }`}>
                    {message.replyTo.senderId === currentUser?.id ? "You" : message.replyTo.senderName}
                  </p>
                  <p className={`text-xs truncate mt-0.5 leading-tight ${
                    isMe ? "text-white/80" : "text-light-muted dark:text-[#A8A8A8]"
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

              {/* Image */}
              {message.type === "image" && (
                <div className="space-y-1.5 mb-0.5">
                  <div
                    className="relative overflow-hidden rounded-xl cursor-pointer group/img"
                    onClick={() => !imgError && setLightboxOpen(true)}
                  >
                    {!imgLoaded && !imgError && (
                      <div className="w-56 h-40 flex items-center justify-center bg-black/15 rounded-xl">
                        <Loader2 className="w-6 h-6 animate-spin text-white/60" />
                      </div>
                    )}
                    {imgError ? (
                      <div className="w-56 h-32 flex flex-col items-center justify-center gap-2 bg-black/15 rounded-xl">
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
                  {message.text && <p className="text-sm pt-1 leading-relaxed">{message.text}</p>}
                </div>
              )}

              {/* Video */}
              {message.type === "video" && (
                <div className="space-y-1.5 mb-0.5">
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
                  {message.text && <p className="text-sm pt-1 leading-relaxed">{message.text}</p>}
                </div>
              )}

              {/* Voice */}
              {message.type === "voice" && <VoicePlayer message={message} isMe={isMe} />}

              {/* File / Document */}
              {message.type === "file" || message.type === "document" ? (
                <div className="space-y-2 py-1">
                  <div
                    className={`flex items-center gap-3 p-2.5 rounded-xl border ${
                      isMe
                        ? "bg-black/20 border-white/20"
                        : "bg-light-surface dark:bg-[#121212] border-light-border dark:border-[#363636]"
                    }`}
                  >
                    <div className={`p-2 rounded-lg flex-shrink-0 ${isMe ? "bg-white/20" : "bg-[#0095F6]/15 text-[#0095F6]"}`}>
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 pr-2">
                      <p className="font-semibold text-xs truncate">
                        {message.originalFileName || message.fileName || "Document"}
                      </p>
                      <p className={`text-[10px] mt-0.5 ${isMe ? "text-white/75" : "text-light-muted dark:text-[#A8A8A8]"}`}>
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
                        className={`p-1.5 rounded-lg flex-shrink-0 ${isMe ? "hover:bg-white/20" : "hover:bg-black/5 dark:hover:bg-white/5"}`}
                        title="Download file"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                  {message.text && <p className="text-sm pt-0.5">{message.text}</p>}
                </div>
              ) : null}

              {/* Location */}
              {message.type === "location" && (
                <LocationMessageBubble
                  message={message}
                  isMe={isMe}
                  conversationId={message.conversationId || activeConversationId}
                  onStop={stopLiveLocationTracking}
                />
              )}

              {/* Text */}
              {(!message.type || message.type === "text") && (
                isEditing ? (
                  <div>
                    <textarea
                      ref={editTextareaRef}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={handleEditKeyDown}
                      className={`w-full bg-transparent resize-none focus:outline-none text-sm leading-relaxed ${
                        isMe ? "text-white placeholder:text-white/50" : "text-light-main dark:text-white"
                      }`}
                      style={{ minHeight: "24px", minWidth: "180px" }}
                    />
                    <div className="flex items-center justify-end gap-2 mt-2">
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${
                          isMe ? "text-white/75 hover:bg-white/10" : "text-light-muted hover:bg-black/5 dark:hover:bg-white/5"
                        }`}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        disabled={!editText.trim() || editText.trim() === message.text}
                        className={`text-xs font-semibold px-3 py-1 rounded-lg transition-colors disabled:opacity-40 ${
                          isMe ? "bg-white/25 hover:bg-white/35 text-white" : "bg-[#0095F6] text-white"
                        }`}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="leading-snug whitespace-pre-wrap break-words select-text">{message.text}</p>
                )
              )}

              {/* Compact Timestamp + crisp status ticks */}
              <div
                className={`flex items-center justify-end gap-1 mt-0.5 text-[10px] select-none ${
                  isMe ? "text-white/75" : "text-light-muted dark:text-[#8E8E8E]"
                }`}
              >
                {isSending && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
                {message.editedAt && <span className="italic opacity-80">edited</span>}
                <span>{message.timestamp}</span>
                {isMe && !isSending && (
                  <span>
                    {message.status === "read" ? (
                      <CheckCheck className="w-3 h-3 text-white" />
                    ) : message.status === "delivered" ? (
                      <CheckCheck className="w-3 h-3 text-white/70" />
                    ) : (
                      <Check className="w-3 h-3 text-white/70" />
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Instagram-style overlapping Reaction Pill */}
          {hasReactions && (
            <div className={`flex flex-wrap gap-1 -mt-2 relative z-10 px-1.5 ${isMe ? "justify-end" : "justify-start"}`}>
              {Object.entries(grouped).map(([emoji, userIds]) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleReact(emoji)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border-2 border-light-bg dark:border-black shadow-sm transition-transform active:scale-95 ${
                    myReaction === emoji
                      ? "bg-[#2C2C2E] text-white ring-1 ring-white/25"
                      : "bg-light-surface dark:bg-[#262626] text-light-main dark:text-white"
                  }`}
                  title={myReaction === emoji ? "Remove reaction" : "React"}
                >
                  <span>{emoji}</span>
                  {userIds.length > 1 && <span className="text-[10px]">{userIds.length}</span>}
                </button>
              ))}
            </div>
          )}

          {/* Instagram Direct "Seen" label on latest read outgoing message */}
          {showSeenLabel && (
            <span className="text-[11px] font-medium text-light-muted dark:text-[#8E8E8E] mt-1 mr-1 select-none">
              Seen
            </span>
          )}
        </div>
      </div>

      {/* Unsend / Delete Sheet — portaled so composer never overlaps */}
      {showDeleteConfirm && createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-light-surface dark:bg-[#262626] border border-light-border dark:border-[#363636] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-5 pb-4 border-b border-light-border/60 dark:border-[#363636]">
              <p className="text-sm font-bold text-light-main dark:text-white">Unsend or delete?</p>
              <p className="text-xs text-light-muted dark:text-[#A8A8A8] mt-1 line-clamp-2">
                {message.text
                  || (message.type === "image"  ? "📷 Photo"
                     : message.type === "video"  ? "🎬 Video"
                     : message.type === "voice"  ? "🎤 Voice message"
                     : "📎 File")}
              </p>
            </div>

            <div className="px-4 py-4 space-y-2.5">
              {isMe && !isSending && (
                <button
                  type="button"
                  onClick={() => handleDelete(true)}
                  className="w-full py-3 px-4 rounded-xl bg-[#FF3040] hover:bg-rose-600 text-white text-sm font-semibold transition-colors"
                >
                  Unsend for everyone
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDelete(false)}
                className="w-full py-3 px-4 rounded-xl bg-light-received dark:bg-[#1C1C1E] hover:opacity-90 text-light-main dark:text-white text-sm font-semibold transition-colors"
              >
                Delete for you
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="w-full py-2.5 px-4 rounded-xl text-light-muted dark:text-[#A8A8A8] text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {lightboxOpen && message.mediaUrl && (
        <MediaLightbox
          src={message.mediaUrl}
          type="image"
          fileName={message.originalFileName || message.fileName}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
};

export default MessageItem;
