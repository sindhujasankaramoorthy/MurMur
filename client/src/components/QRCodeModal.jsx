// client/src/components/QRCodeModal.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  X, Download, Share2, RefreshCw, QrCode, Loader2, AlertCircle, Check
} from "lucide-react";
import QRCode from "qrcode";
import api from "../api/client";
import Avatar from "./Avatar";
import { useChat } from "../context/ChatContext";
import { useSwipeDownDismiss } from "../hooks/useSwipeDownDismiss";

const QRCodeModal = ({ onClose }) => {
  const { currentUser } = useChat();
  const canvasRef = useRef(null);

  const [token,     setToken]     = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [regen,     setRegen]     = useState(false);
  const [error,     setError]     = useState("");
  const [copied,    setCopied]    = useState(false);
  const [shared,    setShared]    = useState(false);
  const swipeDown = useSwipeDownDismiss({ enabled: true, onClose });

  const QR_DATA = (t) => `murmur://qr/${t}`;

  const drawQR = useCallback(async (t) => {
    if (!canvasRef.current || !t) return;
    try {
      await QRCode.toCanvas(canvasRef.current, QR_DATA(t), {
        width:  220,
        margin: 2,
        color: {
          dark:  "#1e1b4b",   // deep violet
          light: "#ffffff"
        },
        errorCorrectionLevel: "M"
      });
    } catch (e) {
      console.error("QR draw error:", e);
    }
  }, []);

  const fetchToken = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/qr/my-code");
      setToken(data.token);
    } catch (err) {
      setError(err.message || "Failed to load QR code.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchToken(); }, [fetchToken]);

  // Re-draw whenever token changes and canvas is ready
  useEffect(() => {
    if (token && canvasRef.current) drawQR(token);
  }, [token, drawQR]);

  const handleRegenerate = async () => {
    setRegen(true);
    setError("");
    try {
      const data = await api.post("/qr/regenerate", {});
      setToken(data.token);
    } catch (err) {
      setError(err.message || "Could not regenerate QR code.");
    } finally {
      setRegen(false);
    }
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link  = document.createElement("a");
    link.href   = canvasRef.current.toDataURL("image/png");
    link.download = `murmur-qr-${currentUser?.username || "me"}.png`;
    link.click();
  };

  const handleShare = async () => {
    if (!canvasRef.current) return;
    if (navigator.share) {
      try {
        canvasRef.current.toBlob(async (blob) => {
          if (!blob) return;
          const file = new File([blob], "murmur-qr.png", { type: "image/png" });
          await navigator.share({
            title:  `Add ${currentUser?.displayName || "me"} on MurMur`,
            text:   `Scan this QR code to add me on MurMur!`,
            files:  [file]
          });
          setShared(true);
          setTimeout(() => setShared(false), 2000);
        }, "image/png");
      } catch (e) {
        if (e.name !== "AbortError") copyFallback();
      }
    } else {
      copyFallback();
    }
  };

  const copyFallback = () => {
    if (!token) return;
    navigator.clipboard.writeText(QR_DATA(token)).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
      style={{ opacity: swipeDown.opacity }}
      onClick={onClose}
      {...swipeDown.handlers}
    >
      <div
        className="w-full max-w-sm bg-light-surface dark:bg-dark-surface rounded-3xl border border-light-border dark:border-dark-border shadow-soft-lg overflow-hidden animate-android-sheet"
        style={swipeDown.sheetStyle}
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-light-border/60 dark:border-dark-border/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 dark:bg-primary/20">
              <QrCode className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-light-main dark:text-dark-main">My QR Code</h3>
              <p className="text-[11px] text-light-muted dark:text-dark-muted">Share to add friends instantly</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-light-muted hover:bg-light-bg dark:hover:bg-dark-bg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* QR Canvas */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative p-4 rounded-2xl bg-white shadow-soft border border-light-border/40 dark:border-dark-border/40">
              {loading ? (
                <div className="w-[220px] h-[220px] flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : error ? (
                <div className="w-[220px] h-[220px] flex flex-col items-center justify-center gap-2 text-rose-500">
                  <AlertCircle className="w-8 h-8" />
                  <p className="text-xs text-center">{error}</p>
                </div>
              ) : (
                <canvas ref={canvasRef} className="rounded-xl" />
              )}
              {/* Avatar overlay at center */}
              {!loading && !error && token && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-10 h-10 rounded-full bg-white p-0.5 shadow-soft">
                    <Avatar
                      src={currentUser?.avatar}
                      alt={currentUser?.displayName}
                      size={36}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* User info below QR */}
            <div className="text-center">
              <p className="font-bold text-light-main dark:text-dark-main">{currentUser?.displayName}</p>
              <p className="text-xs text-light-muted dark:text-dark-muted">@{currentUser?.username}</p>
            </div>
          </div>

          {/* Error */}
          {error && !loading && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )}

          {/* Action buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={handleShare}
              disabled={loading || !!error}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-primary/10 dark:bg-primary/20 hover:bg-primary/20 dark:hover:bg-primary/30 disabled:opacity-40 transition-colors"
            >
              {shared
                ? <Check className="w-4 h-4 text-emerald-500" />
                : <Share2 className="w-4 h-4 text-primary" />
              }
              <span className="text-[11px] font-semibold text-primary">{shared ? "Shared!" : "Share"}</span>
            </button>

            <button
              onClick={handleDownload}
              disabled={loading || !!error}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-primary/10 dark:bg-primary/20 hover:bg-primary/20 dark:hover:bg-primary/30 disabled:opacity-40 transition-colors"
            >
              <Download className="w-4 h-4 text-primary" />
              <span className="text-[11px] font-semibold text-primary">Save</span>
            </button>

            <button
              onClick={handleRegenerate}
              disabled={loading || regen}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-primary/10 dark:bg-primary/20 hover:bg-primary/20 dark:hover:bg-primary/30 disabled:opacity-40 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 text-primary ${regen ? "animate-spin" : ""}`} />
              <span className="text-[11px] font-semibold text-primary">New Code</span>
            </button>
          </div>

          <p className="text-center text-[11px] text-light-muted dark:text-dark-muted">
            Regenerating creates a new code — your old one stops working.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default QRCodeModal;
