// client/src/pages/CallHistory.jsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Phone, Video, PhoneMissed, PhoneIncoming, PhoneOutgoing,
  RefreshCw, Loader2, PhoneCall, Search, X, ArrowLeft
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Avatar from "../components/Avatar";
import { useChat } from "../context/ChatContext";
import { useCall } from "../context/CallContext";
import api from "../api/client";

// ── Formatters ────────────────────────────────────────────────────────────────

const fmtDuration = (s) => {
  if (!s || s < 1) return null;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m === 0) return `${sec} sec`;
  return sec > 0 ? `${m} min ${sec} sec` : `${m} min`;
};

const fmtDateTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (d.toDateString() === today.toDateString()) return `Today, ${timeStr}`;
  if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${timeStr}`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + `, ${timeStr}`;
};

// ── Filter tab config ─────────────────────────────────────────────────────────

const TABS = [
  { id: "all",      label: "All"      },
  { id: "missed",   label: "Missed"   },
  { id: "outgoing", label: "Outgoing" },
  { id: "incoming", label: "Incoming" },
];

// ── CallRow ───────────────────────────────────────────────────────────────────

const CallRow = ({ call, myId, onCallback, activeCall }) => {
  const isCaller  = (call.caller._id || call.caller.id)?.toString() === myId;
  const peer      = isCaller ? call.recipient : call.caller;
  const isVideo   = call.type === "video";
  const isMissed  = call.status === "missed" || call.status === "declined";
  const isDeclined = call.status === "declined";
  const dur       = fmtDuration(call.duration);
  const dateLabel = fmtDateTime(call.startedAt || call.createdAt);

  let Icon, iconColor, statusLabel, statusColor;
  if (isMissed) {
    Icon        = PhoneMissed;
    iconColor   = "text-rose-400";
    statusColor = "text-rose-400";
    statusLabel = isDeclined ? "Declined" : (isCaller ? "No answer" : "Missed call");
  } else if (isCaller) {
    Icon        = PhoneOutgoing;
    iconColor   = "text-primary";
    statusColor = "text-light-muted dark:text-dark-muted";
    statusLabel = "Outgoing";
  } else {
    Icon        = PhoneIncoming;
    iconColor   = "text-emerald-400";
    statusColor = "text-light-muted dark:text-dark-muted";
    statusLabel = "Incoming";
  }

  return (
    <div className="flex items-center gap-3 px-3 py-3 rounded-2xl hover:bg-light-bg dark:hover:bg-dark-bg transition-colors group">
      {/* Avatar */}
      <Avatar src={peer.profilePicture} alt={peer.displayName} size={46} />

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-light-main dark:text-dark-main truncate">
          {peer.displayName || peer.username}
        </p>

        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${iconColor}`} />
          <span className={`text-xs font-medium ${statusColor}`}>{statusLabel}</span>

          {/* Voice / Video badge */}
          <span className="text-xs text-light-muted dark:text-dark-muted">
            · {isVideo ? "Video" : "Voice"}
          </span>

          {/* Duration — only for completed calls */}
          {dur && !isMissed && (
            <span className="text-xs text-light-muted dark:text-dark-muted">· {dur}</span>
          )}
        </div>

        {/* Full date + time */}
        <p className="text-[11px] text-light-muted dark:text-dark-muted mt-0.5">{dateLabel}</p>
      </div>

      {/* Callback button — visible on mobile touch, hover-revealed on desktop */}
      <button
        onClick={() => onCallback(call)}
        disabled={!!activeCall}
        title={`Call back (${isVideo ? "video" : "voice"})`}
        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 text-[#0095F6] hover:bg-[#0095F6]/10 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
      >
        {isVideo
          ? <Video className="w-4 h-4" />
          : <Phone className="w-4 h-4" />}
      </button>
    </div>
  );
};

// ── Main page ─────────────────────────────────────────────────────────────────

const CallHistory = () => {
  const [calls, setCalls]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [hasMore, setHasMore]   = useState(false);
  const [tab, setTab]           = useState("all");
  const [query, setQuery]       = useState("");

  const { currentUser, startChatWithUser } = useChat();
  const { startCall, activeCall }          = useCall();
  const navigate = useNavigate();

  const loadCalls = useCallback(async (before) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (before) params.set("before", before);
      const data = await api.get(`/calls/history?${params}`);
      const list = data.calls || [];
      setCalls((prev) => before ? [...prev, ...list] : list);
      setHasMore(list.length === 50);
    } catch (err) {
      console.error("[CallHistory]", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCalls(); }, [loadCalls]);

  const handleCallback = async (call) => {
    const myId   = currentUser?.id?.toString();
    const isCaller = (call.caller._id || call.caller.id)?.toString() === myId;
    const peer   = isCaller ? call.recipient : call.caller;
    const peerId = (peer._id || peer.id)?.toString();
    await startChatWithUser({ id: peerId, displayName: peer.displayName, profilePicture: peer.profilePicture });
    startCall(peerId, peer.displayName || peer.username, peer.profilePicture || "", call.type);
  };

  // ── Client-side filter + search ──────────────────────────────────────────────
  const myId = currentUser?.id?.toString();

  const filtered = useMemo(() => {
    return calls.filter((call) => {
      const isCaller  = (call.caller._id || call.caller.id)?.toString() === myId;
      const peer      = isCaller ? call.recipient : call.caller;
      const isMissed  = call.status === "missed" || call.status === "declined";

      // Tab filter
      if (tab === "missed"   && !isMissed)  return false;
      if (tab === "outgoing" && (!isCaller || isMissed)) return false;
      if (tab === "incoming" && (isCaller  || isMissed)) return false;

      // Name search
      if (query.trim()) {
        const name = (peer.displayName || peer.username || "").toLowerCase();
        if (!name.includes(query.trim().toLowerCase())) return false;
      }

      return true;
    });
  }, [calls, tab, query, myId]);

  // ── Render ────────────────────────────────────────────────────────────────────

  if (loading && calls.length === 0) {
    return (
      <div className="flex items-center justify-center h-full py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div
      className="max-w-lg mx-auto px-4 pt-5 pb-6 flex flex-col gap-4"
      style={{ paddingTop: "max(16px, env(safe-area-inset-top, 16px))" }}
    >

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="md:hidden min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626]"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-lg font-bold text-light-main dark:text-dark-main">Call History</h2>
        </div>
        <span className="text-xs text-light-muted dark:text-dark-muted">
          {filtered.length} {filtered.length === 1 ? "call" : "calls"}
        </span>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-light-muted dark:text-dark-muted pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name…"
          className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted dark:placeholder:text-dark-muted focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              tab === t.id
                ? "bg-primary text-white shadow-soft"
                : "bg-light-surface dark:bg-dark-surface text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Empty state */}
      {filtered.length === 0 && !loading && (
        <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
          <div className="w-16 h-16 rounded-3xl bg-light-surface dark:bg-dark-surface flex items-center justify-center">
            <PhoneCall className="w-7 h-7 text-light-muted dark:text-dark-muted" />
          </div>
          <p className="text-sm font-semibold text-light-main dark:text-dark-main">
            {query ? "No calls match your search" : "No calls yet"}
          </p>
          <p className="text-xs text-light-muted dark:text-dark-muted">
            {query ? "Try a different name" : "Your call history will appear here"}
          </p>
        </div>
      )}

      {/* Call list */}
      <div className="space-y-0.5">
        {filtered.map((call) => (
          <CallRow
            key={call._id || call.callId}
            call={call}
            myId={myId}
            onCallback={handleCallback}
            activeCall={activeCall}
          />
        ))}
      </div>

      {/* Load more */}
      {hasMore && !loading && (
        <button
          onClick={() => {
            const last = calls[calls.length - 1];
            loadCalls(last?.startedAt || last?.createdAt);
          }}
          className="w-full py-2.5 rounded-xl border border-light-border dark:border-dark-border text-sm text-light-muted dark:text-dark-muted hover:bg-light-surface dark:hover:bg-dark-surface transition-colors flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" /> Load more
        </button>
      )}

      {loading && calls.length > 0 && (
        <div className="flex justify-center mt-2">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
};

export default CallHistory;
