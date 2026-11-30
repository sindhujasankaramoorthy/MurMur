// client/src/components/ActiveCallScreen.jsx
import React, { useRef } from "react";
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
  connected:  null,   // show duration instead
  declined:   "Call declined",
  ended:      "Call ended",
  timeout:    "No answer",
  busy:       "User is busy",
  error:      "Call failed"
};

const ActiveCallScreen = () => {
  const {
    activeCall, callStatus, isMuted, isCameraOff, isSpeakerOn,
    duration, endCall, cancelCall, toggleMute, toggleCamera,
    switchCamera, toggleSpeaker, localVideoRef, remoteVideoRef
  } = useCall();

  const isTerminal = ["declined", "ended", "timeout", "busy", "error"].includes(callStatus);
  if (!activeCall && !isTerminal) return null;

  const peer      = activeCall;
  const isVideo   = peer?.type === "video";
  const isCaller  = peer?.role === "caller";
  const isRinging = callStatus === "calling" || callStatus === "ringing";
  const isConnected = callStatus === "connected";
  const label     = isConnected ? fmt(duration) : (statusLabel[callStatus] ?? "");
  const canEnd    = !isTerminal;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#1A1D2B] via-[#232840] to-[#2A3047]" />

      {/* Remote video (video calls) */}
      {isVideo && (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
      )}

      {/* Soft glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-primary/20 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center px-6 py-10 w-full max-w-sm">

        {/* Local video preview (video calls, top-right corner) */}
        {isVideo && isConnected && (
          <div className="absolute top-4 right-4 w-24 h-32 rounded-2xl overflow-hidden border-2 border-white/20 shadow-xl bg-black">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover mirror"
              style={{ transform: "scaleX(-1)" }}
            />
          </div>
        )}

        {/* Avatar (audio calls or pre-connect) */}
        {(!isVideo || !isConnected) && (
          <div className="relative mb-6">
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

        <h2 className="text-2xl font-bold text-white mb-1">
          {peer?.peerName ?? "…"}
        </h2>

        {/* Status / duration */}
        <p className={`text-sm font-medium mb-10 ${
          isConnected ? "text-emerald-400 tabular-nums" : "text-white/50"
        }`}>
          {label || "…"}
        </p>

        {/* Controls */}
        {canEnd ? (
          <div className="flex items-center justify-center gap-5 flex-wrap">
            {/* Mute */}
            {isConnected && (
              <CtrlBtn
                onClick={toggleMute}
                active={isMuted}
                activeClass="bg-white/90 text-gray-900"
                idleClass="bg-white/15 hover:bg-white/25 text-white"
                label={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </CtrlBtn>
            )}

            {/* Speaker */}
            {isConnected && (
              <CtrlBtn
                onClick={toggleSpeaker}
                active={!isSpeakerOn}
                activeClass="bg-white/90 text-gray-900"
                idleClass="bg-white/15 hover:bg-white/25 text-white"
                label={isSpeakerOn ? "Speaker" : "Earpiece"}
              >
                {isSpeakerOn
                  ? <Volume2 className="w-5 h-5" />
                  : <VolumeX className="w-5 h-5" />}
              </CtrlBtn>
            )}

            {/* Camera toggle (video calls only) */}
            {isVideo && isConnected && (
              <CtrlBtn
                onClick={toggleCamera}
                active={isCameraOff}
                activeClass="bg-white/90 text-gray-900"
                idleClass="bg-white/15 hover:bg-white/25 text-white"
                label={isCameraOff ? "Camera off" : "Camera"}
              >
                {isCameraOff
                  ? <VideoOff className="w-5 h-5" />
                  : <Video className="w-5 h-5" />}
              </CtrlBtn>
            )}

            {/* Flip camera (video calls only, mobile) */}
            {isVideo && isConnected && (
              <CtrlBtn
                onClick={switchCamera}
                idleClass="bg-white/15 hover:bg-white/25 text-white"
                label="Flip"
              >
                <RotateCcw className="w-5 h-5" />
              </CtrlBtn>
            )}

            {/* End / Cancel */}
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={isRinging && isCaller ? cancelCall : endCall}
                className="w-16 h-16 rounded-full bg-rose-500 hover:bg-rose-400 active:scale-95 transition-all shadow-xl flex items-center justify-center"
              >
                <PhoneOff className="w-7 h-7 text-white" />
              </button>
              <span className="text-[11px] text-white/50">
                {isRinging && isCaller ? "Cancel" : "End"}
              </span>
            </div>
          </div>
        ) : (
          <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
            <Phone className="w-6 h-6 text-white/40" />
          </div>
        )}
      </div>
    </div>
  );
};

const CtrlBtn = ({ onClick, active, activeClass = "", idleClass = "", label, children }) => (
  <div className="flex flex-col items-center gap-2">
    <button
      onClick={onClick}
      className={`w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-95 ${
        active ? activeClass : idleClass
      }`}
    >
      {children}
    </button>
    {label && <span className="text-[11px] text-white/50">{label}</span>}
  </div>
);

export default ActiveCallScreen;
