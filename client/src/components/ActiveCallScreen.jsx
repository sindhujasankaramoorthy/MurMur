// client/src/components/ActiveCallScreen.jsx
import React, { useRef, useState, useEffect } from "react";
import {
  PhoneOff, Mic, MicOff, Volume2, VolumeX,
  Video, VideoOff, RotateCcw, Phone
} from "lucide-react";
import Avatar from "./Avatar";
import { useCall } from "../context/CallContext";

const fmt = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const statusLabel = {
  calling:    "Calling…",
  ringing:    "Ringing…",
  connecting: "Connecting…",
  connected:  null,
  declined:   "Call declined",
  ended:      "Call ended",
  timeout:    "No answer",
  busy:       "User is busy",
  error:      "Call failed"
};

// ── Draggable PiP wrapper ─────────────────────────────────────────────────────
const DraggablePip = ({ children }) => {
  const [pos, setPos] = useState(null); // null = CSS default (top-right)
  const drag = useRef({ active: false, ox: 0, oy: 0 });

  const onDown = (e) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    drag.current = { active: true, ox: cx - rect.left, oy: cy - rect.top };
  };

  useEffect(() => {
    const onMove = (e) => {
      if (!drag.current.active) return;
      e.preventDefault();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      setPos({ x: cx - drag.current.ox, y: cy - drag.current.oy });
    };
    const onUp = () => { drag.current.active = false; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    };
  }, []);

  const style = pos
    ? { position: "fixed", left: pos.x, top: pos.y, touchAction: "none" }
    : { position: "absolute", top: 80, right: 16, touchAction: "none" };

  return (
    <div
      style={style}
      className="w-28 h-36 rounded-2xl overflow-hidden border-2 border-white/30 shadow-2xl bg-black cursor-grab active:cursor-grabbing z-20"
      onMouseDown={onDown}
      onTouchStart={onDown}
    >
      {children}
    </div>
  );
};

// ── Control button ─────────────────────────────────────────────────────────────
const CtrlBtn = ({ onClick, active, activeClass = "bg-white/90 text-gray-900", idleClass = "bg-white/15 hover:bg-white/25 text-white", label, children }) => (
  <div className="flex flex-col items-center gap-1.5">
    <button
      onClick={onClick}
      className={`w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-95 ${active ? activeClass : idleClass}`}
    >
      {children}
    </button>
    {label && <span className="text-[11px] text-white/60">{label}</span>}
  </div>
);

// ── Main component ─────────────────────────────────────────────────────────────
const ActiveCallScreen = () => {
  const {
    activeCall, callStatus, isMuted, isCameraOff, isSpeakerOn, facingMode,
    duration, endCall, cancelCall, toggleMute, toggleCamera,
    switchCamera, toggleSpeaker, localVideoRef, remoteVideoRef
  } = useCall();

  const isTerminal   = ["declined", "ended", "timeout", "busy", "error"].includes(callStatus);
  if (!activeCall && !isTerminal) return null;

  const peer        = activeCall;
  const isVideo     = peer?.type === "video";
  const isCaller    = peer?.role === "caller";
  const isRinging   = callStatus === "calling" || callStatus === "ringing";
  const isConnected = callStatus === "connected";
  const label       = isConnected ? fmt(duration) : (statusLabel[callStatus] ?? "");
  const canEnd      = !isTerminal;
  const showVideo   = isVideo && isConnected;

  return (
    <div className="fixed inset-0 z-[90] overflow-hidden">

      {/* ── Background: the other person's video (fullscreen) or gradient ──
           Muted: their audio plays through the hidden <audio> in CallContext, and
           mobile browsers only autoplay muted video. */}
      {showVideo ? (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover bg-black"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#000000] via-[#121212] to-[#1C1C1E]" />
      )}

      {/* Soft glow overlay */}
      {!showVideo && (
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      )}

      {/* Dark gradient overlays so text/controls are readable over video */}
      {showVideo && (
        <>
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent pointer-events-none z-10" />
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 to-transparent pointer-events-none z-10" />
        </>
      )}

      {/* ── Your own camera PiP (top-right, draggable, mirrored like a selfie) ── */}
      {showVideo && (
        <DraggablePip>
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
            style={facingMode === "user" ? { transform: "scaleX(-1)" } : undefined}
          />
        </DraggablePip>
      )}

      {/* ── Top section: avatar + name + status ── */}
      <div className={`absolute inset-x-0 top-0 z-20 flex flex-col items-center px-6 ${showVideo ? "pt-12" : "pt-20"}`}>

        {/* Avatar (audio calls or pre-connect) */}
        {!showVideo && (
          <div className="relative mb-5">
            {isRinging && (
              <>
                <div className="absolute inset-0 scale-125 rounded-full bg-primary/25 animate-ping" />
                <div className="absolute inset-0 scale-150 rounded-full bg-primary/15 animate-ping" style={{ animationDelay: "0.4s" }} />
              </>
            )}
            <Avatar
              src={peer?.peerAvatar}
              alt={peer?.peerName}
              size={100}
              className="relative z-10 ring-4 ring-white/10 shadow-2xl"
            />
          </div>
        )}

        <h2 className="text-2xl font-bold text-white drop-shadow-lg">
          {peer?.peerName ?? "…"}
        </h2>
        <p className={`text-sm font-medium mt-1 drop-shadow ${
          isConnected ? "text-emerald-400 tabular-nums" : "text-white/60"
        }`}>
          {label || "…"}
        </p>
      </div>

      {/* ── Terminal state icon ── */}
      {isTerminal && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
            <Phone className="w-6 h-6 text-white/40" />
          </div>
        </div>
      )}

      {/* ── Bottom controls ── */}
      {canEnd && (
        <div className="absolute inset-x-0 bottom-0 z-20 pb-10 px-6">
          <div className="flex items-center justify-center gap-5 flex-wrap">

            {/* Mute */}
            {isConnected && (
              <CtrlBtn onClick={toggleMute} active={isMuted} label={isMuted ? "Unmute" : "Mute"}>
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </CtrlBtn>
            )}

            {/* Speaker */}
            {isConnected && (
              <CtrlBtn
                onClick={toggleSpeaker}
                active={!isSpeakerOn}
                label={isSpeakerOn ? "Speaker" : "Earpiece"}
              >
                {isSpeakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </CtrlBtn>
            )}

            {/* Camera toggle */}
            {isVideo && isConnected && (
              <CtrlBtn onClick={toggleCamera} active={isCameraOff} label={isCameraOff ? "Cam off" : "Camera"}>
                {isCameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              </CtrlBtn>
            )}

            {/* Flip camera */}
            {isVideo && isConnected && (
              <CtrlBtn onClick={switchCamera} label="Flip">
                <RotateCcw className="w-5 h-5" />
              </CtrlBtn>
            )}

            {/* End / Cancel */}
            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={isRinging && isCaller ? cancelCall : endCall}
                className="w-16 h-16 rounded-full bg-rose-500 hover:bg-rose-400 active:scale-95 transition-all shadow-xl flex items-center justify-center"
              >
                <PhoneOff className="w-7 h-7 text-white" />
              </button>
              <span className="text-[11px] text-white/60">
                {isRinging && isCaller ? "Cancel" : "End"}
              </span>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default ActiveCallScreen;
