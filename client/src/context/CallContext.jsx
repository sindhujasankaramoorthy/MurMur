// client/src/context/CallContext.jsx
import React, {
  createContext, useContext, useEffect, useRef, useState, useCallback
} from "react";
import { useSocket } from "./SocketContext";

const CallContext = createContext();

const API_BASE = import.meta.env.VITE_API_URL || "/api";

async function fetchIceConfig() {
  const token = localStorage.getItem("murmur-token");
  const res = await fetch(`${API_BASE}/calls/ice-config`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw new Error("Failed to fetch ICE config");
  const data = await res.json();
  return data.iceServers;
}

export const CallProvider = ({ children }) => {
  const { socket } = useSocket();

  // ── Call state ─────────────────────────────────────────────────────────────
  const [incomingCall, setIncomingCall] = useState(null);
  // { callId, peerId, peerName, peerAvatar, type, role: "caller"|"recipient" }
  const [activeCall,   setActiveCall]   = useState(null);
  // "calling"|"ringing"|"connecting"|"connected"|"declined"|"ended"|"timeout"|"busy"|"error"
  const [callStatus,   setCallStatus]   = useState(null);
  const [isMuted,      setIsMuted]      = useState(false);
  const [isCameraOff,  setIsCameraOff]  = useState(false);
  const [isSpeakerOn,  setIsSpeakerOn]  = useState(true);
  const [duration,     setDuration]     = useState(0);
  const [facingMode,   setFacingMode]   = useState("user");

  // ── Refs ───────────────────────────────────────────────────────────────────
  const pcRef          = useRef(null);
  const localStream    = useRef(null);
  const remoteStream   = useRef(null);
  const remoteAudioRef = useRef(null);
  const localVideoRef  = useRef(null);
  const remoteVideoRef = useRef(null);
  const durationTimer  = useRef(null);
  const pendingIce     = useRef([]);

  // ── Cleanup ────────────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStream.current) {
      localStream.current.getTracks().forEach((t) => t.stop());
      localStream.current = null;
    }
    remoteStream.current = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (localVideoRef.current)  localVideoRef.current.srcObject  = null;
    if (durationTimer.current) {
      clearInterval(durationTimer.current);
      durationTimer.current = null;
    }
    pendingIce.current = [];
    setDuration(0);
    setIsMuted(false);
    setIsCameraOff(false);
    setFacingMode("user");
  }, []);

  // ── Create RTCPeerConnection ───────────────────────────────────────────────
  const createPC = useCallback(async (callId) => {
    const iceServers = await fetchIceConfig();
    const pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (e) => {
      if (e.candidate && socket) {
        socket.emit("call_ice_candidate", { callId, candidate: e.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setCallStatus("connected");
        setDuration(0);
        durationTimer.current = setInterval(() => setDuration((d) => d + 1), 1000);
      }
    };

    pc.ontrack = (e) => {
      if (!e.streams[0]) return;
      const stream = e.streams[0];
      // Tracks usually arrive before "connected", while the video element isn't mounted yet;
      // keep the stream so the callStatus effect can attach it once it is.
      remoteStream.current = stream;
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
        remoteVideoRef.current.play().catch(() => {});
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = stream;
        remoteAudioRef.current.play().catch(() => {});
      }
    };

    pcRef.current = pc;
    return pc;
  }, [socket]);

  // ── Get media stream ───────────────────────────────────────────────────────
  const getStream = async (callType, facing = "user") => {
    const constraints = callType === "video"
      ? { audio: true, video: { facingMode: facing } }
      : { audio: true, video: false };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    localStream.current = stream;
    // Video element may not be in DOM yet (renders only after "connected").
    // We attach it here if already mounted; the callStatus effect below handles the rest.
    if (callType === "video" && localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
      localVideoRef.current.play().catch(() => {});
    }
    return stream;
  };

  // ── Attach both streams when the video elements mount (on "connected") ─────
  useEffect(() => {
    if (callStatus !== "connected") return;
    if (localStream.current && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream.current;
      localVideoRef.current.play().catch(() => {});
    }
    if (remoteStream.current && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream.current;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, [callStatus]);

  // ── Drain queued ICE candidates ────────────────────────────────────────────
  const drainPendingIce = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    for (const candidate of pendingIce.current) {
      try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch { /* ignore */ }
    }
    pendingIce.current = [];
  }, []);

  // ── Public API ─────────────────────────────────────────────────────────────

  const startCall = useCallback(async (recipientId, peerName, peerAvatar, type = "voice") => {
    if (!socket) return;
    cleanup();
    socket.emit("call_initiate", { recipientId, type });
    setActiveCall({ callId: null, peerId: recipientId, peerName, peerAvatar, type, role: "caller" });
    setCallStatus("calling");   // show "Calling…" before server confirms ringing
  }, [socket, cleanup]);

  const acceptCall = useCallback(async () => {
    if (!incomingCall || !socket) return;
    const { callId, callerId, callerName, callerAvatar, type } = incomingCall;
    setIncomingCall(null);
    setActiveCall({ callId, peerId: callerId, peerName: callerName, peerAvatar: callerAvatar, type, role: "recipient" });
    setCallStatus("connecting");

    // Be ready for the caller's offer before telling them we accepted, otherwise it is dropped
    try {
      const pc = await createPC(callId);
      const stream = await getStream(type, facingMode);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    } catch (err) {
      console.error("[call] accept error:", err);
      socket.emit("call_decline", { callId });
      cleanup();
      setActiveCall(null);
      setCallStatus("error");
      setTimeout(() => setCallStatus(null), 3000);
      return;
    }
    socket.emit("call_accept", { callId });
  }, [incomingCall, socket, createPC, facingMode, cleanup]);

  const declineCall = useCallback(() => {
    if (!incomingCall || !socket) return;
    socket.emit("call_decline", { callId: incomingCall.callId });
    setIncomingCall(null);
  }, [incomingCall, socket]);

  const cancelCall = useCallback(() => {
    if (!activeCall || !socket) return;
    socket.emit("call_cancel", { callId: activeCall.callId });
    cleanup();
    setActiveCall(null);
    setCallStatus(null);
  }, [activeCall, socket, cleanup]);

  const endCall = useCallback(() => {
    if (!activeCall || !socket) return;
    socket.emit("call_end", { callId: activeCall.callId });
    cleanup();
    setActiveCall(null);
    setCallStatus(null);
  }, [activeCall, socket, cleanup]);

  const toggleMute = useCallback(() => {
    if (!localStream.current) return;
    const willMute = !isMuted;
    localStream.current.getAudioTracks().forEach((t) => { t.enabled = !willMute; });
    setIsMuted(willMute);
  }, [isMuted]);

  const toggleCamera = useCallback(() => {
    if (!localStream.current) return;
    const willOff = !isCameraOff;
    localStream.current.getVideoTracks().forEach((t) => { t.enabled = !willOff; });
    setIsCameraOff(willOff);
  }, [isCameraOff]);

  const switchCamera = useCallback(async () => {
    if (!localStream.current || !pcRef.current) return;
    const newFacing = facingMode === "user" ? "environment" : "user";
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: newFacing },
        audio: false
      });
      const newVideoTrack = newStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === "video");
      if (sender) await sender.replaceTrack(newVideoTrack);

      // Replace in localStream
      const oldVideoTrack = localStream.current.getVideoTracks()[0];
      if (oldVideoTrack) {
        oldVideoTrack.stop();
        localStream.current.removeTrack(oldVideoTrack);
      }
      localStream.current.addTrack(newVideoTrack);

      if (localVideoRef.current) {
        // null-reset forces the video element to pick up the updated stream
        localVideoRef.current.srcObject = null;
        localVideoRef.current.srcObject = localStream.current;
        localVideoRef.current.play().catch(() => {});
      }
      setFacingMode(newFacing);
    } catch (err) {
      console.error("[call] switchCamera error:", err);
    }
  }, [facingMode]);

  const toggleSpeaker = useCallback(() => {
    // On mobile browsers, there's no direct Web API to switch to earpiece/speaker.
    // We store the state so the UI can reflect it; actual device routing depends on OS.
    if (remoteAudioRef.current) {
      // Some browsers support setSinkId to route audio
      if (typeof remoteAudioRef.current.setSinkId === "function") {
        const sinkId = isSpeakerOn ? "default" : "";
        remoteAudioRef.current.setSinkId(sinkId).catch(() => {});
      }
    }
    setIsSpeakerOn((prev) => !prev);
  }, [isSpeakerOn]);

  // ── Socket event handlers ──────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // Server confirmed recipient's device was reached → upgrade to ringing
    const onCalling = ({ callId }) => {
      setActiveCall((prev) => prev ? { ...prev, callId } : null);
      setCallStatus("calling");
    };

    const onRinging = ({ callId }) => {
      setActiveCall((prev) => prev ? { ...prev, callId } : null);
      setCallStatus("ringing");
    };

    // Server used socket.timeout().emit("call_incoming", data, ackFn)
    // The ack arg confirms the recipient's device received the notification
    const onIncoming = (data, ack) => {
      if (typeof ack === "function") ack(); // confirm delivery → server emits call_ringing to caller
      if (activeCall) {
        socket.emit("call_decline", { callId: data.callId });
        return;
      }
      setIncomingCall(data);
      // Show OS notification when app is backgrounded
      if (document.hidden && "serviceWorker" in navigator && Notification.permission === "granted") {
        navigator.serviceWorker.ready.then((reg) => {
          reg.showNotification(`Incoming ${data.type === "video" ? "video" : "voice"} call`, {
            body:             data.callerName || "Someone is calling you",
            icon:             data.callerAvatar || "/icons/icon-192.png",
            badge:            "/icons/icon-192.png",
            tag:              "murmur-call",
            requireInteraction: true,
            vibrate:          [300, 100, 300, 100, 300],
            data:             { url: "/dashboard", type: "incoming_call", callId: data.callId }
          });
        }).catch(() => {});
      }
    };

    const onAccepted = async ({ callId }) => {
      setCallStatus("connecting");
      try {
        const pc = await createPC(callId);
        const callType = activeCall?.type || "voice";
        const stream = await getStream(callType, facingMode);
        stream.getTracks().forEach((t) => pc.addTrack(t, stream));
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("call_offer", { callId, sdp: offer });
      } catch (err) {
        console.error("[call] offer error:", err);
        endCall();
      }
    };

    const onOffer = async ({ callId, sdp }) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await drainPendingIce();
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("call_answer", { callId, sdp: answer });
        setCallStatus("connecting");
      } catch (err) {
        console.error("[call] answer error:", err);
      }
    };

    const onAnswer = async ({ sdp }) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await drainPendingIce();
      } catch (err) {
        console.error("[call] setRemoteDescription error:", err);
      }
    };

    const onIceCandidate = async ({ candidate }) => {
      const pc = pcRef.current;
      if (!pc) return;
      if (pc.remoteDescription) {
        try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch { /* ignore */ }
      } else {
        pendingIce.current.push(candidate);
      }
    };

    const onDeclined = () => {
      cleanup();
      setActiveCall(null);
      setCallStatus("declined");
      setTimeout(() => setCallStatus(null), 3000);
    };

    const onCancelled = () => {
      setIncomingCall(null);
      // Dismiss the call OS notification if still showing
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.getNotifications({ tag: "murmur-call" }).then((notifs) => notifs.forEach((n) => n.close()));
        }).catch(() => {});
      }
    };

    const onEnded = () => {
      cleanup();
      setActiveCall(null);
      setIncomingCall(null);
      setCallStatus("ended");
      setTimeout(() => setCallStatus(null), 2000);
    };

    const onTimeout = () => {
      cleanup();
      setActiveCall(null);
      setCallStatus("timeout");
      setTimeout(() => setCallStatus(null), 3000);
    };

    const onBusy = () => {
      cleanup();
      setActiveCall(null);
      setCallStatus("busy");
      setTimeout(() => setCallStatus(null), 3000);
    };

    const onError = ({ message }) => {
      cleanup();
      setActiveCall(null);
      setIncomingCall(null);
      setCallStatus("error");
      setTimeout(() => setCallStatus(null), 3000);
      console.warn("[call] server error:", message);
    };

    socket.on("call_calling",      onCalling);
    socket.on("call_ringing",      onRinging);
    socket.on("call_incoming",     onIncoming);
    socket.on("call_accepted",     onAccepted);
    socket.on("call_offer",        onOffer);
    socket.on("call_answer",       onAnswer);
    socket.on("call_ice_candidate",onIceCandidate);
    socket.on("call_declined",     onDeclined);
    socket.on("call_cancelled",    onCancelled);
    socket.on("call_ended",        onEnded);
    socket.on("call_timeout",      onTimeout);
    socket.on("call_busy",         onBusy);
    socket.on("call_error",        onError);

    return () => {
      socket.off("call_calling",      onCalling);
      socket.off("call_ringing",      onRinging);
      socket.off("call_incoming",     onIncoming);
      socket.off("call_accepted",     onAccepted);
      socket.off("call_offer",        onOffer);
      socket.off("call_answer",       onAnswer);
      socket.off("call_ice_candidate",onIceCandidate);
      socket.off("call_declined",     onDeclined);
      socket.off("call_cancelled",    onCancelled);
      socket.off("call_ended",        onEnded);
      socket.off("call_timeout",      onTimeout);
      socket.off("call_busy",         onBusy);
      socket.off("call_error",        onError);
    };
  }, [socket, activeCall, createPC, drainPendingIce, cleanup, endCall, facingMode]);

  return (
    <CallContext.Provider value={{
      incomingCall,
      activeCall,
      callStatus,
      isMuted,
      isCameraOff,
      isSpeakerOn,
      facingMode,
      duration,
      remoteAudioRef,
      localVideoRef,
      remoteVideoRef,
      startCall,
      acceptCall,
      declineCall,
      cancelCall,
      endCall,
      toggleMute,
      toggleCamera,
      switchCamera,
      toggleSpeaker
    }}>
      {/* Hidden audio element for remote audio stream */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} />
      {children}
    </CallContext.Provider>
  );
};

export const useCall = () => {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error("useCall must be used within CallProvider");
  return ctx;
};
