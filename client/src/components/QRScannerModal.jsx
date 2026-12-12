// client/src/components/QRScannerModal.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X, Camera, CameraOff, QrCode, Loader2, AlertCircle,
  UserPlus, UserCheck, Users, Clock, Ban, ScanLine, Keyboard, Upload
} from "lucide-react";
import jsQR from "jsqr";
import api from "../api/client";
import Avatar from "./Avatar";
import { useChat } from "../context/ChatContext";

const QR_PREFIX = "murmur://qr/";
const TOKEN_RE  = /^[a-f0-9]{32}$/;

// Extract token from "murmur://qr/<token>" or bare token
const extractToken = (raw) => {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith(QR_PREFIX)) {
    const t = trimmed.slice(QR_PREFIX.length);
    return TOKEN_RE.test(t) ? t : null;
  }
  return TOKEN_RE.test(trimmed) ? trimmed : null;
};

const STATES = {
  IDLE:       "idle",
  REQUESTING: "requesting",
  SCANNING:   "scanning",
  DENIED:     "denied",
  LOADING:    "loading",
  RESULT:     "result",
  ERROR:      "error",
  MANUAL:     "manual",
};

const QRScannerModal = ({ onClose }) => {
  const { sendFriendRequest, getFriendshipStatus } = useChat();

  const videoRef      = useRef(null);
  const canvasRef     = useRef(null);
  const streamRef     = useRef(null);
  const rafRef        = useRef(null);
  const lastTokenRef  = useRef(null);
  const fileInputRef  = useRef(null);

  const [phase,          setPhase]          = useState(STATES.IDLE);
  const [error,          setError]          = useState("");
  const [manualInput,    setManualInput]    = useState("");
  const [profile,        setProfile]        = useState(null); // { user, friendshipStatus, requestId }
  const [friendAction,   setFriendAction]   = useState(""); // "sending" | "sent" | "error"
  const [scanOverlay,    setScanOverlay]    = useState(false); // green flash on scan

  // ── Camera ────────────────────────────────────────────────────────────────────
  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    setPhase(STATES.REQUESTING);
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      setPhase(STATES.SCANNING);
    } catch (err) {
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setPhase(STATES.DENIED);
      } else {
        setError("Could not access camera: " + (err.message || "Unknown error"));
        setPhase(STATES.ERROR);
      }
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  // ── Scan loop ─────────────────────────────────────────────────────────────────
  const scan = useCallback(() => {
    if (phase !== STATES.SCANNING) return;
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(scan);
      return;
    }
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "dontInvert"
    });
    if (code?.data) {
      const token = extractToken(code.data);
      if (token && token !== lastTokenRef.current) {
        lastTokenRef.current = token;
        lookupToken(token);
        return;
      }
    }
    rafRef.current = requestAnimationFrame(scan);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase === STATES.SCANNING) rafRef.current = requestAnimationFrame(scan);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, scan]);

  // ── Lookup ────────────────────────────────────────────────────────────────────
  const lookupToken = useCallback(async (token) => {
    stopCamera();
    setScanOverlay(true);
    setTimeout(() => setScanOverlay(false), 400);
    setPhase(STATES.LOADING);
    setError("");
    try {
      const data = await api.get(`/qr/lookup/${token}`);
      setProfile(data);
      setPhase(STATES.RESULT);
    } catch (err) {
      setError(err.message || "Invalid or expired QR code.");
      setPhase(STATES.ERROR);
    }
  }, [stopCamera]);

  // ── Manual input ──────────────────────────────────────────────────────────────
  const handleManualSubmit = (e) => {
    e.preventDefault();
    const token = extractToken(manualInput);
    if (!token) {
      setError("Please enter a valid MurMur QR code or token.");
      return;
    }
    lookupToken(token);
  };

  // ── Friend request ────────────────────────────────────────────────────────────
  const handleSendRequest = async () => {
    if (!profile?.user) return;
    setFriendAction("sending");
    const result = await sendFriendRequest(profile.user);
    if (result.success) {
      setFriendAction("sent");
      setProfile((p) => ({ ...p, friendshipStatus: "sent" }));
    } else {
      setFriendAction("error");
      setTimeout(() => setFriendAction(""), 2500);
    }
  };

  // ── Retry (re-open camera) ────────────────────────────────────────────────────
  const handleRetry = () => {
    lastTokenRef.current = null;
    setProfile(null);
    setFriendAction("");
    setError("");
    setManualInput("");
    startCamera();
  };

  // ── Upload QR image ───────────────────────────────────────────────────────────
  const handleUploadQR = (e) => {
    const file = e.target.files?.[0];
    if (!fileInputRef.current) return;
    fileInputRef.current.value = "";          // reset so same file can be re-picked
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }
    stopCamera();
    setPhase(STATES.LOADING);
    setError("");

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = canvasRef.current || document.createElement("canvas");
      canvas.width  = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "attemptBoth"      // try both normal and inverted
      });
      if (!code?.data) {
        setError("No QR code found in that image. Try a clearer photo.");
        setPhase(STATES.ERROR);
        return;
      }
      const token = extractToken(code.data);
      if (!token) {
        setError("This QR code isn't a MurMur code.");
        setPhase(STATES.ERROR);
        return;
      }
      lookupToken(token);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Could not read that image file.");
      setPhase(STATES.ERROR);
    };
    img.src = url;
  };

  // ── Friendship status display ─────────────────────────────────────────────────
  const statusConfig = {
    self:     { icon: <Users className="w-4 h-4" />,     label: "That's you!",         cls: "bg-primary/10 text-primary" },
    friends:  { icon: <UserCheck className="w-4 h-4" />, label: "Already Friends",     cls: "bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400" },
    sent:     { icon: <Clock className="w-4 h-4" />,     label: "Request Sent",        cls: "bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400" },
    received: { icon: <UserPlus className="w-4 h-4" />,  label: "They Sent You a Request", cls: "bg-primary/10 text-primary" },
    blocked:  { icon: <Ban className="w-4 h-4" />,       label: "Blocked",             cls: "bg-rose-100 dark:bg-rose-950/30 text-rose-500" },
    none:     null,
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      {/* Hidden file input for QR image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUploadQR}
      />
      <div
        className="w-full max-w-sm bg-light-surface dark:bg-[#1C1C1E] rounded-t-3xl sm:rounded-2xl border-t sm:border border-light-border dark:border-[#262626] shadow-soft-lg overflow-hidden max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-light-border/60 dark:border-dark-border/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 dark:bg-primary/20">
              <ScanLine className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-light-main dark:text-dark-main">Scan QR Code</h3>
              <p className="text-[11px] text-light-muted dark:text-dark-muted">Point camera at a MurMur QR code</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-light-muted hover:bg-light-bg dark:hover:bg-dark-bg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">

          {/* ── REQUESTING ── */}
          {phase === STATES.REQUESTING && (
            <div className="flex flex-col items-center gap-3 py-10">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm font-semibold text-light-main dark:text-dark-main">Requesting camera…</p>
            </div>
          )}

          {/* ── SCANNING ── */}
          {(phase === STATES.SCANNING || phase === STATES.LOADING) && (
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-square">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {/* Hidden canvas for jsQR */}
              <canvas ref={canvasRef} className="hidden" />

              {/* Scan overlay guides */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className={`w-48 h-48 rounded-2xl transition-colors duration-300 ${scanOverlay ? "border-4 border-emerald-400" : "border-2 border-white/60"}`}>
                  {/* Corner marks */}
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-primary rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-primary rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-primary rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-primary rounded-br-lg" />
                </div>
                {/* Animated scan line */}
                <div className="absolute w-44 h-0.5 bg-primary/70 animate-bounce" style={{ animationDuration: "2s" }} />
              </div>

              {phase === STATES.LOADING && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-white" />
                </div>
              )}
            </div>
          )}

          {/* ── DENIED ── */}
          {phase === STATES.DENIED && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="p-4 rounded-full bg-rose-100 dark:bg-rose-950/30">
                <CameraOff className="w-8 h-8 text-rose-500" />
              </div>
              <div>
                <p className="font-semibold text-light-main dark:text-dark-main">Camera Access Denied</p>
                <p className="text-xs text-light-muted dark:text-dark-muted mt-1">
                  Allow camera access in your browser settings, then try again.
                </p>
              </div>
              <button
                onClick={handleRetry}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {/* ── ERROR ── */}
          {phase === STATES.ERROR && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-sm font-semibold flex items-center gap-2 w-full">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
              </div>
              <button
                onClick={handleRetry}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors"
              >
                Scan Again
              </button>
            </div>
          )}

          {/* ── RESULT ── */}
          {phase === STATES.RESULT && profile && (
            <div className="space-y-4">
              {/* Profile card */}
              <div className="p-4 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border flex items-start gap-3">
                <Avatar
                  src={profile.user.avatar}
                  alt={profile.user.displayName}
                  size={52}
                  isOnline={profile.user.isOnline}
                  showStatus
                />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-light-main dark:text-dark-main truncate">
                    {profile.user.displayName}
                  </p>
                  <p className="text-xs text-primary font-semibold">@{profile.user.username}</p>
                  {profile.user.bio && (
                    <p className="text-xs text-light-muted dark:text-dark-muted mt-1 leading-relaxed line-clamp-2">
                      {profile.user.bio}
                    </p>
                  )}
                </div>
              </div>

              {/* Friendship status badge */}
              {profile.friendshipStatus !== "none" && statusConfig[profile.friendshipStatus] && (
                <div className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold ${statusConfig[profile.friendshipStatus].cls}`}>
                  {statusConfig[profile.friendshipStatus].icon}
                  {statusConfig[profile.friendshipStatus].label}
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-2">
                {profile.friendshipStatus === "none" && (
                  <button
                    onClick={handleSendRequest}
                    disabled={friendAction === "sending" || friendAction === "sent"}
                    className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    {friendAction === "sending" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : friendAction === "sent" ? (
                      <><UserCheck className="w-4 h-4" /> Request Sent!</>
                    ) : friendAction === "error" ? (
                      <><AlertCircle className="w-4 h-4" /> Try again</>
                    ) : (
                      <><UserPlus className="w-4 h-4" /> Send Friend Request</>
                    )}
                  </button>
                )}
                <button
                  onClick={handleRetry}
                  className={`py-3 rounded-xl border border-light-border dark:border-dark-border text-sm font-semibold text-light-muted dark:text-dark-muted hover:bg-light-bg dark:hover:bg-dark-bg transition-colors flex items-center justify-center gap-2 ${profile.friendshipStatus === "none" ? "px-3" : "flex-1"}`}
                >
                  <ScanLine className="w-4 h-4" />
                  {profile.friendshipStatus !== "none" ? "Scan Another" : ""}
                </button>
              </div>
            </div>
          )}

          {/* ── Fallback options: Upload / Manual ── */}
          {(phase === STATES.SCANNING || phase === STATES.DENIED || phase === STATES.ERROR || phase === STATES.MANUAL) && (
            <div className="space-y-2">
              {/* Upload + Manual buttons row */}
              {phase !== STATES.MANUAL && (
                <div className="flex gap-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-xs font-semibold text-light-main dark:text-dark-main hover:border-primary hover:text-primary transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload QR Image
                  </button>
                  <button
                    onClick={() => { stopCamera(); setPhase(STATES.MANUAL); setError(""); }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-xs font-semibold text-light-muted dark:text-dark-muted hover:border-primary hover:text-primary transition-colors"
                  >
                    <Keyboard className="w-3.5 h-3.5" /> Enter Code
                  </button>
                </div>
              )}

              {/* Manual input form */}
              {phase === STATES.MANUAL && (
                <form onSubmit={handleManualSubmit} className="space-y-3">
                  {error && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-semibold text-light-main dark:text-dark-main mb-1.5">
                      MurMur QR Code
                    </label>
                    <input
                      type="text"
                      value={manualInput}
                      onChange={(e) => { setManualInput(e.target.value); setError(""); }}
                      placeholder="Paste murmur://qr/... or just the token"
                      className="w-full px-4 py-3 rounded-xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all font-mono"
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="py-3 px-4 rounded-xl border border-light-border dark:border-dark-border text-sm font-semibold text-light-muted hover:bg-light-bg dark:hover:bg-dark-bg transition-colors flex items-center gap-1.5"
                    >
                      <Upload className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="py-3 px-4 rounded-xl border border-light-border dark:border-dark-border text-sm font-semibold text-light-muted hover:bg-light-bg dark:hover:bg-dark-bg transition-colors flex items-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors"
                    >
                      Look Up
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default QRScannerModal;

