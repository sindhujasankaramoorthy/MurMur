// client/src/components/IncomingCallModal.jsx
import React, { useEffect, useRef } from "react";
import { Phone, PhoneOff, Video } from "lucide-react";
import Avatar from "./Avatar";
import { useCall } from "../context/CallContext";
import { useSocket } from "../context/SocketContext";

const IncomingCallModal = () => {
  const { incomingCall, acceptCall, declineCall } = useCall();
  const { socket } = useSocket();
  const ringRef = useRef(null);

  // Acknowledge receipt to server so caller gets "Ringing" status
  useEffect(() => {
    if (!incomingCall || !socket) return;
    // The server used socket.timeout().emit(..., ack) — the client-side ack is
    // sent automatically by Socket.IO when the event handler runs with an ack arg.
    // This effect is a no-op here because we handle it in the socket.on listener below.
  }, [incomingCall, socket]);

  useEffect(() => {
    if (!incomingCall) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    let stopped = false;
    const ring = () => {
      if (stopped) return;
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 440;
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
      ringRef.current = setTimeout(ring, 1200);
    };
    ring();
    return () => {
      stopped = true;
      clearTimeout(ringRef.current);
      ctx.close().catch(() => {});
    };
  }, [incomingCall]);

  if (!incomingCall) return null;

  const isVideo = incomingCall.type === "video";

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <div className="relative w-full sm:max-w-xs bg-[#1C1C1E] border-t sm:border border-[#262626] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-primary/40 to-transparent pointer-events-none" />

        <div className="flex flex-col items-center pt-8 pb-6 px-6 relative z-10">
          <div className="relative mb-5">
            <div className="absolute inset-0 rounded-full bg-primary/30 animate-ping scale-125" />
            <div className="absolute inset-0 rounded-full bg-primary/15 animate-ping scale-150" style={{ animationDelay: "0.3s" }} />
            <Avatar
              src={incomingCall.callerAvatar}
              alt={incomingCall.callerName}
              size={80}
              className="relative z-10 ring-4 ring-white/20"
            />
          </div>

          <p className="text-sm font-medium text-white/60 mb-1">
            Incoming {isVideo ? "Video" : "Voice"} Call
          </p>
          <h2 className="text-2xl font-bold text-white mb-0.5">
            {incomingCall.callerName}
          </h2>

          <div className="flex items-center gap-1 mt-2 mb-6">
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </div>

          <div className="flex items-center justify-around w-full px-4">
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={declineCall}
                className="w-16 h-16 rounded-full bg-rose-500 hover:bg-rose-400 active:scale-95 transition-all shadow-lg flex items-center justify-center"
              >
                <PhoneOff className="w-7 h-7 text-white" />
              </button>
              <span className="text-xs text-white/60 font-medium">Decline</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                onClick={acceptCall}
                className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 active:scale-95 transition-all shadow-lg flex items-center justify-center"
              >
                {isVideo
                  ? <Video className="w-7 h-7 text-white" />
                  : <Phone className="w-7 h-7 text-white" />}
              </button>
              <span className="text-xs text-white/60 font-medium">Accept</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IncomingCallModal;
