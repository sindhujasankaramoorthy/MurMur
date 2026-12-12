// client/src/components/MessageInput.jsx
import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Send, Smile, Paperclip, Mic, Image as ImageIcon,
  FileText, Video, X, Loader2, AlertCircle, Square, MapPin
} from "lucide-react";
import EmojiPicker, { Theme as EmojiTheme } from "emoji-picker-react";
import { useChat } from "../context/ChatContext";
import { useTheme } from "../context/ThemeContext";
import LocationShareModal from "./LocationShareModal";
import { useBackClose } from "../hooks/useBackClose";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

// File validation — matches server MIME_TO_TYPE
const ACCEPT_IMAGE    = "image/jpeg,image/jpg,image/png,image/webp";
const ACCEPT_VIDEO    = "video/mp4,video/webm";
const ACCEPT_FILE     = "application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain";

const TYPE_LABEL = { image: "Photo", video: "Video", file: "Document" };

const formatBytes = (b) => {
  if (!b) return "";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

const MessageInput = ({ conversationId }) => {
  const { sendMessage, startTyping, stopTyping, replyingTo, clearReplyingTo } = useChat();
  const { isDark } = useTheme();
  const [text, setText] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  // Voice recording state
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceTimer, setVoiceTimer] = useState(0);
  const [pendingVoice, setPendingVoice] = useState(null); // { blob, duration, previewUrl }
  const [voiceMicError, setVoiceMicError] = useState("");
  const [waveformBars, setWaveformBars] = useState(() => Array(28).fill(4));
  const mediaRecorderRef = useRef(null);
  const voiceChunksRef   = useRef([]);
  const voiceTimerRef    = useRef(null);
  const audioCtxRef      = useRef(null);
  const analyserRef      = useRef(null);
  const rafRef           = useRef(null);
  const streamRef        = useRef(null);

  // File upload state
  const [showLocationModal, setShowLocationModal] = useState(false);
  useBackClose(showLocationModal, () => setShowLocationModal(false));
  const [pendingFile, setPendingFile] = useState(null);       // { file, preview?, type, label }
  const [uploadProgress, setUploadProgress] = useState(0);    // 0-100
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const xhrRef = useRef(null);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimerRef = useRef(null);
  const emojiPickerRef = useRef(null);
  const emojiButtonRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 120) + "px";
    }
  }, [text]);

  // Close emoji picker on outside click
  useEffect(() => {
    if (!showEmojis) return;
    const handler = (e) => {
      if (
        emojiPickerRef.current && !emojiPickerRef.current.contains(e.target) &&
        emojiButtonRef.current && !emojiButtonRef.current.contains(e.target)
      ) {
        setShowEmojis(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showEmojis]);

  // Insert emoji at current cursor position in the textarea
  const insertEmoji = useCallback((emojiData) => {
    const textarea = textareaRef.current;
    const emoji = emojiData.emoji;
    if (!textarea) {
      setText((prev) => prev + emoji);
      return;
    }
    const start = textarea.selectionStart ?? text.length;
    const end   = textarea.selectionEnd   ?? text.length;
    const newText = text.slice(0, start) + emoji + text.slice(end);
    setText(newText);
    // Restore focus + cursor after React re-render
    requestAnimationFrame(() => {
      textarea.focus();
      const pos = start + emoji.length;
      textarea.setSelectionRange(pos, pos);
    });
  }, [text]);

  const handleTextChange = (e) => {
    setText(e.target.value);
    startTyping(conversationId);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => stopTyping(conversationId), 2000);
  };

  // ── File selection ─────────────────────────────────────────────────────────
  const triggerFileInput = (accept) => {
    setShowAttachMenu(false);
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (!fileInputRef.current) return;
    fileInputRef.current.value = "";           // allow re-selecting same file
    if (!file) return;

    setUploadError("");
    setUploadProgress(0);

    // Determine type from MIME
    const mime = file.type;
    let type = null;
    if (["image/jpeg","image/jpg","image/png","image/webp"].includes(mime)) type = "image";
    else if (["video/mp4","video/webm"].includes(mime)) type = "video";
    else if ([
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/plain"
    ].includes(mime)) type = "file";

    if (!type) {
      setUploadError("File type not supported.");
      return;
    }

    // Build preview URL for image/video
    const preview = type === "image" || type === "video"
      ? URL.createObjectURL(file)
      : null;

    setPendingFile({ file, preview, type, label: TYPE_LABEL[type] });
  };

  const cancelPending = useCallback(() => {
    if (xhrRef.current) { xhrRef.current.abort(); xhrRef.current = null; }
    if (pendingFile?.preview) URL.revokeObjectURL(pendingFile.preview);
    setPendingFile(null);
    setUploading(false);
    setUploadProgress(0);
    setUploadError("");
  }, [pendingFile]);

  // ── Upload + send ──────────────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    const hasText = text.trim().length > 0;
    const hasFile = Boolean(pendingFile);
    if (!hasText && !hasFile) return;

    // Send pure-text message
    if (hasText && !hasFile) {
      clearTimeout(typingTimerRef.current);
      stopTyping(conversationId);
      sendMessage(conversationId, { type: "text", text: text.trim(), replyTo: replyingTo });
      clearReplyingTo();
      setText("");
      setShowEmojis(false);
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      return;
    }

    // Upload media then send
    setUploading(true);
    setUploadError("");
    setUploadProgress(0);

    const token = localStorage.getItem("murmur-token");
    const formData = new FormData();
    formData.append("file", pendingFile.file);
    formData.append("conversationId", conversationId);

    try {
      const result = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;

        xhr.upload.addEventListener("progress", (evt) => {
          if (evt.lengthComputable) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        });

        xhr.addEventListener("load", () => {
          xhrRef.current = null;
          if (xhr.status >= 200 && xhr.status < 300) {
            try { resolve(JSON.parse(xhr.responseText)); }
            catch { reject(new Error("Invalid server response")); }
          } else {
            try {
              const body = JSON.parse(xhr.responseText);
              reject(new Error(body.message || `Upload failed (${xhr.status})`));
            } catch {
              reject(new Error(`Upload failed (${xhr.status})`));
            }
          }
        });

        xhr.addEventListener("error",  () => { xhrRef.current = null; reject(new Error("Network error during upload")); });
        xhr.addEventListener("abort",  () => { xhrRef.current = null; reject(new Error("Upload cancelled")); });

        xhr.open("POST", `${API_BASE}/media/upload`);
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        xhr.send(formData);
      });

      if (!result.success) throw new Error(result.message || "Upload failed");

      // Send media message via socket
      clearTimeout(typingTimerRef.current);
      stopTyping(conversationId);
      sendMessage(conversationId, {
        type:             result.messageType,
        mediaUrl:         result.mediaUrl,
        originalFileName: result.originalFileName,
        fileSize:         result.fileSize,
        mimeType:         result.mimeType,
        text:             text.trim(),
        replyTo:          replyingTo
      });

      // Clear everything
      clearReplyingTo();
      if (pendingFile?.preview) URL.revokeObjectURL(pendingFile.preview);
      setPendingFile(null);
      setText("");
      setShowEmojis(false);
      setUploadProgress(0);
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    } catch (err) {
      if (err.message !== "Upload cancelled") {
        setUploadError(err.message || "Upload failed. Please try again.");
      }
    } finally {
      setUploading(false);
    }
  }, [text, pendingFile, conversationId, sendMessage, stopTyping, replyingTo, clearReplyingTo]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // ── Voice recording ────────────────────────────────────────────────────────
  const BAR_COUNT = 28;

  // Declared first so startRecording's interval callback can reference it
  const stopRecordingFn = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    clearInterval(voiceTimerRef.current);
  }, []);

  const stopVisualizer = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    analyserRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    setVoiceMicError("");
    setWaveformBars(Array(BAR_COUNT).fill(4));
    try {
      // No echoCancellation/noiseSuppression — those are for live calls and
      // actively suppress the laptop mic when no earphones are connected.
      // autoGainControl keeps volume consistent across devices.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation:  false,
          noiseSuppression:  false,
          autoGainControl:   true,
          channelCount:      1
        }
      });
      streamRef.current = stream;

      // ── Live waveform via AudioContext analyser ───────────────────────────
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      // Resume in case browser suspended the context (Chrome autoplay policy)
      if (audioCtx.state === "suspended") await audioCtx.resume();
      const source   = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;             // 128 bins — covers voice range (85–3kHz) across more bars
      analyser.smoothingTimeConstant = 0.5; // snappier response for heartbeat feel
      source.connect(analyser);
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      let smooth = Array(BAR_COUNT).fill(4);

      const drawFrame = () => {
        if (!analyserRef.current) return;
        analyser.getByteFrequencyData(freqData);
        // Cover 0–60% of bins (voice range 85–~8kHz), skip ultrasonic tail
        const usable  = Math.floor(freqData.length * 0.6);
        const binSize = usable / BAR_COUNT;
        const next = Array.from({ length: BAR_COUNT }, (_, i) => {
          let sum = 0, count = 0;
          const lo = Math.floor(i * binSize);
          const hi = Math.max(lo + 1, Math.floor((i + 1) * binSize));
          for (let j = lo; j < hi; j++) { sum += freqData[j]; count++; }
          const avg = sum / count;
          // 160× gain so quiet speech visibly moves bars; floor at 6%
          return Math.max(6, Math.min(100, (avg / 255) * 160));
        });
        // Exponential smoothing — 0.4 attack / 0.4 decay for snappy heartbeat feel
        smooth = smooth.map((v, i) => {
          const target = next[i];
          return target > v ? v * 0.4 + target * 0.6 : v * 0.6 + target * 0.4;
        });
        setWaveformBars([...smooth]);
        rafRef.current = requestAnimationFrame(drawFrame);
      };
      drawFrame();

      // ── MediaRecorder ─────────────────────────────────────────────────────
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/ogg";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      voiceChunksRef.current = [];
      let seconds = 0;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) voiceChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        stopVisualizer();
        clearInterval(voiceTimerRef.current);
        setWaveformBars(Array(BAR_COUNT).fill(4));
        const blob = new Blob(voiceChunksRef.current, { type: mimeType });
        const previewUrl = URL.createObjectURL(blob);
        setPendingVoice({ blob, duration: seconds, previewUrl });
        setIsRecordingVoice(false);
        setVoiceTimer(0);
      };

      recorder.start(100);
      setIsRecordingVoice(true);
      setVoiceTimer(0);
      voiceTimerRef.current = setInterval(() => {
        seconds++;
        setVoiceTimer(seconds);
        if (seconds >= 300) stopRecordingFn();
      }, 1000);
    } catch {
      setVoiceMicError("Microphone access denied. Please allow microphone permission.");
    }
  }, [stopVisualizer]);

  const stopRecording = stopRecordingFn;

  const cancelVoice = useCallback(() => {
    stopRecordingFn();
    stopVisualizer();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (pendingVoice?.previewUrl) URL.revokeObjectURL(pendingVoice.previewUrl);
    setPendingVoice(null);
    setIsRecordingVoice(false);
    setVoiceTimer(0);
    setWaveformBars(Array(BAR_COUNT).fill(4));
    setVoiceMicError("");
  }, [pendingVoice, stopRecordingFn, stopVisualizer]);

  const sendVoiceMessage = useCallback(async () => {
    if (!pendingVoice) return;
    setUploading(true);
    setUploadError("");
    setUploadProgress(0);

    const token = localStorage.getItem("murmur-token");
    const ext = pendingVoice.blob.type.includes("ogg") ? ".ogg" : ".webm";
    const formData = new FormData();
    formData.append("file", pendingVoice.blob, `voice${ext}`);
    formData.append("conversationId", conversationId);

    try {
      const result = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;
        xhr.upload.addEventListener("progress", (evt) => {
          if (evt.lengthComputable) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        });
        xhr.addEventListener("load", () => {
          xhrRef.current = null;
          if (xhr.status >= 200 && xhr.status < 300) {
            try { resolve(JSON.parse(xhr.responseText)); }
            catch { reject(new Error("Invalid server response")); }
          } else {
            try { reject(new Error(JSON.parse(xhr.responseText).message || `Upload failed (${xhr.status})`)); }
            catch { reject(new Error(`Upload failed (${xhr.status})`)); }
          }
        });
        xhr.addEventListener("error", () => { xhrRef.current = null; reject(new Error("Network error")); });
        xhr.addEventListener("abort", () => { xhrRef.current = null; reject(new Error("Upload cancelled")); });
        xhr.open("POST", `${API_BASE}/media/upload`);
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        xhr.send(formData);
      });

      if (!result.success) throw new Error(result.message || "Upload failed");

      const fmtDuration = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      sendMessage(conversationId, {
        type:          "voice",
        mediaUrl:      result.mediaUrl,
        mimeType:      result.mimeType,
        fileSize:      result.fileSize,
        voiceDuration: pendingVoice.duration,
        replyTo:       replyingTo
      });

      clearReplyingTo();
      if (pendingVoice.previewUrl) URL.revokeObjectURL(pendingVoice.previewUrl);
      setPendingVoice(null);
      setUploadProgress(0);
    } catch (err) {
      if (err.message !== "Upload cancelled") setUploadError(err.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }, [pendingVoice, conversationId, sendMessage, replyingTo, clearReplyingTo]);

  const canSend = (text.trim().length > 0 || Boolean(pendingFile) || Boolean(pendingVoice)) && !uploading;

  return (
    <div
      className="px-3 py-2.5 md:px-5 md:py-3 bg-light-surface dark:bg-black border-t border-light-border/60 dark:border-[#262626] relative flex-shrink-0"
      style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom, 10px))" }}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* Full Emoji Picker */}
      {showEmojis && (
        <div
          ref={emojiPickerRef}
          className="absolute bottom-full left-0 mb-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <EmojiPicker
            onEmojiClick={insertEmoji}
            theme={isDark ? EmojiTheme.DARK : EmojiTheme.LIGHT}
            searchPlaceholder="Search emojis…"
            width={Math.min(340, window.innerWidth - 24)}
            height={380}
            lazyLoadEmojis
            skinTonesDisabled={false}
          />
        </div>
      )}

      {/* Attachment Menu */}
      {showAttachMenu && (
        <div className="absolute bottom-full left-3 mb-2 p-2 rounded-2xl bg-light-surface dark:bg-[#262626] border border-light-border dark:border-[#363636] shadow-soft-lg flex flex-col gap-1 w-48 animate-in fade-in slide-in-from-bottom-2 duration-150 z-20 text-xs font-semibold">
          <button
            type="button"
            onClick={() => triggerFileInput(ACCEPT_IMAGE)}
            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-light-bg dark:hover:bg-dark-bg text-light-main dark:text-dark-main text-left transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-pink-500/10 text-pink-500 flex items-center justify-center">
              <ImageIcon className="w-4 h-4" />
            </div>
            <span>Photo / Image</span>
          </button>
          <button
            type="button"
            onClick={() => triggerFileInput(ACCEPT_VIDEO)}
            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-light-bg dark:hover:bg-dark-bg text-light-main dark:text-dark-main text-left transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-violet-500/10 text-violet-500 flex items-center justify-center">
              <Video className="w-4 h-4" />
            </div>
            <span>Video</span>
          </button>
          <button
            type="button"
            onClick={() => triggerFileInput(ACCEPT_FILE)}
            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-light-bg dark:hover:bg-dark-bg text-light-main dark:text-dark-main text-left transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <span>Document</span>
          </button>
          <button
            type="button"
            onClick={() => { setShowAttachMenu(false); setShowLocationModal(true); }}
            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-light-bg dark:hover:bg-dark-bg text-light-main dark:text-dark-main text-left transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <span>Location</span>
          </button>
        </div>
      )}

      {/* Location share modal */}
      {showLocationModal && (
        <LocationShareModal
          conversationId={conversationId}
          onClose={() => setShowLocationModal(false)}
        />
      )}

      {/* Reply Preview Panel */}
      {replyingTo && (
        <div className="mb-3 flex items-start gap-2 px-3 py-2 rounded-2xl bg-light-bg dark:bg-dark-bg border border-light-border/60 dark:border-dark-border/60">
          <div className="flex-1 min-w-0 border-l-[3px] border-primary/70 pl-2">
            <p className="text-[11px] font-bold text-primary dark:text-secondary truncate">
              Replying to {replyingTo.senderName}
            </p>
            {replyingTo.messageType === "image" && <p className="text-xs text-light-muted dark:text-dark-muted">📷 Photo</p>}
            {replyingTo.messageType === "video" && <p className="text-xs text-light-muted dark:text-dark-muted">🎬 Video</p>}
            {replyingTo.messageType === "voice" && <p className="text-xs text-light-muted dark:text-dark-muted">🎤 Voice message</p>}
            {replyingTo.messageType === "file"  && <p className="text-xs text-light-muted dark:text-dark-muted">📎 Document</p>}
            {(!replyingTo.messageType || replyingTo.messageType === "text") && replyingTo.content && (
              <p className="text-xs text-light-muted dark:text-dark-muted truncate">{replyingTo.content}</p>
            )}
          </div>
          <button
            type="button"
            onClick={clearReplyingTo}
            className="p-1 rounded-lg text-light-muted hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex-shrink-0 mt-0.5"
            title="Cancel reply"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* File Preview Panel */}
      {pendingFile && (
        <div className="mb-3 p-3 rounded-2xl bg-light-bg dark:bg-dark-bg border border-light-border/60 dark:border-dark-border/60 space-y-2.5">
          <div className="flex items-start gap-3">
            {/* Thumbnail */}
            {pendingFile.type === "image" && pendingFile.preview && (
              <img
                src={pendingFile.preview}
                alt="Preview"
                className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
              />
            )}
            {pendingFile.type === "video" && pendingFile.preview && (
              <video
                src={pendingFile.preview}
                className="w-16 h-16 rounded-xl object-cover flex-shrink-0 bg-black"
                muted
              />
            )}
            {pendingFile.type === "file" && (
              <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FileText className="w-7 h-7 text-primary" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-light-main dark:text-dark-main truncate">
                {pendingFile.file.name}
              </p>
              <p className="text-[11px] text-light-muted dark:text-dark-muted mt-0.5">
                {pendingFile.label} · {formatBytes(pendingFile.file.size)}
              </p>
              {uploadError && (
                <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {uploadError}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={cancelPending}
              className="p-1.5 rounded-lg text-light-muted hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex-shrink-0"
              title="Remove"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Upload progress bar */}
          {uploading && (
            <div className="space-y-1">
              <div className="w-full h-1.5 rounded-full bg-light-border dark:bg-dark-border overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-[10px] text-light-muted dark:text-dark-muted text-right">
                {uploadProgress}%
              </p>
            </div>
          )}
        </div>
      )}

      {/* Mic permission error */}
      {voiceMicError && (
        <p className="mb-2 text-xs text-rose-500 flex items-center gap-1.5 px-1">
          <AlertCircle className="w-3.5 h-3.5" /> {voiceMicError}
        </p>
      )}

      {/* Voice Preview (after recording stops, before sending) */}
      {pendingVoice && !isRecordingVoice && (
        <div className="mb-3 p-3 rounded-2xl bg-light-bg dark:bg-dark-bg border border-light-border/60 dark:border-dark-border/60 space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
              <Mic className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-light-main dark:text-dark-main">Voice message</p>
              <p className="text-[11px] text-light-muted dark:text-dark-muted">
                {Math.floor(pendingVoice.duration / 60)}:{String(pendingVoice.duration % 60).padStart(2, "0")} · tap Send to deliver
              </p>
            </div>
            <button
              type="button"
              onClick={cancelVoice}
              className="p-1.5 rounded-lg text-light-muted hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex-shrink-0"
              title="Discard"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {/* Recorded waveform (frozen bars) + upload progress */}
          <div className="flex items-center gap-[2px] h-6 px-1">
            {Array(28).fill(0).map((_, i) => {
              const seed = Math.sin(i * 2.5 + 1) * 0.5 + 0.5;
              return (
                <span
                  key={i}
                  className="w-[3px] rounded-full bg-primary/50"
                  style={{ height: `${20 + seed * 70}%` }}
                />
              );
            })}
          </div>
          {uploading && (
            <div className="w-full h-1 rounded-full bg-light-border dark:bg-dark-border overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}
        </div>
      )}

      {/* Voice Recording Active Bar — live waveform */}
      {isRecordingVoice ? (
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
          {/* Pulsing dot */}
          <span className="relative flex-shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 block" />
            <span className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-rose-400 animate-ping opacity-75" />
          </span>

          {/* Live waveform bars */}
          <div className="flex-1 flex items-center justify-center gap-[2px] h-9 overflow-hidden">
            {waveformBars.map((h, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-rose-500 dark:bg-rose-400 origin-center"
                style={{
                  height: `${h}%`,
                  transition: "height 60ms ease-out",
                  opacity: 0.55 + (h / 100) * 0.45
                }}
              />
            ))}
          </div>

          {/* Timer */}
          <span className="text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums flex-shrink-0 min-w-[36px] text-right">
            {Math.floor(voiceTimer / 60)}:{String(voiceTimer % 60).padStart(2, "0")}
          </span>

          {/* Stop button */}
          <button
            type="button"
            onClick={stopRecording}
            className="flex-shrink-0 w-8 h-8 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-soft"
            title="Stop recording"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Cancel */}
          <button
            type="button"
            onClick={cancelVoice}
            className="flex-shrink-0 p-1.5 rounded-lg text-rose-400 hover:text-rose-600 transition-colors"
            title="Cancel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-end gap-1.5 px-2 py-1.5 rounded-[26px] bg-light-received dark:bg-[#121212] border border-light-border dark:border-[#363636]">
          {/* Attachment Toggle (Instagram blue circle) */}
          <button
            type="button"
            onClick={() => { setShowAttachMenu(!showAttachMenu); setShowEmojis(false); }}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors flex-shrink-0 ${
              showAttachMenu
                ? "bg-white text-black"
                : "bg-[#0095F6] hover:bg-[#1877F2] text-white"
            }`}
            title="Attach file, photo or video"
            aria-label="Attach media"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {/* Emoji Toggle — desktop only (mobile uses system keyboard emoji) */}
          <button
            ref={emojiButtonRef}
            type="button"
            onClick={() => { setShowEmojis(!showEmojis); setShowAttachMenu(false); }}
            className={`hidden md:flex w-9 h-9 rounded-full items-center justify-center transition-colors flex-shrink-0 ${
              showEmojis
                ? "bg-[#0095F6] text-white"
                : "text-light-muted dark:text-[#A8A8A8] hover:text-light-main dark:hover:text-white"
            }`}
            title="Choose emoji"
            aria-label="Choose emoji"
          >
            <Smile className="w-5 h-5" />
          </button>

          {/* Multiline Textarea */}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder={pendingFile ? "Add a caption…" : "Message…"}
            rows={1}
            className="flex-1 py-2 px-2 bg-transparent text-[15px] md:text-sm text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none resize-none overflow-hidden leading-snug self-center"
            style={{ minHeight: "36px", maxHeight: "120px" }}
          />

          {/* Quick Image + Voice Record Buttons when no text typed */}
          {!pendingFile && !pendingVoice && !text.trim() && (
            <>
              <button
                type="button"
                onClick={startRecording}
                className="w-9 h-9 rounded-full flex items-center justify-center text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex-shrink-0"
                title="Record Voice Note"
                aria-label="Record Voice Note"
              >
                <Mic className="w-5 h-5" strokeWidth={1.9} />
              </button>
              <button
                type="button"
                onClick={() => triggerFileInput(ACCEPT_IMAGE)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-light-main dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex-shrink-0"
                title="Send Photo"
                aria-label="Send Photo"
              >
                <ImageIcon className="w-5 h-5" strokeWidth={1.9} />
              </button>
            </>
          )}

          {/* Send Button (Instagram Direct style) */}
          {canSend && (
            <button
              type="button"
              onClick={pendingVoice ? sendVoiceMessage : handleSubmit}
              disabled={!canSend}
              className="px-3.5 h-9 rounded-full bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-bold transition-all active:scale-95 flex items-center justify-center flex-shrink-0 gap-1"
              title="Send Message"
            >
              {uploading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <><span>Send</span><Send className="w-3.5 h-3.5" /></>}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default MessageInput;
