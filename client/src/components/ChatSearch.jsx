// client/src/components/ChatSearch.jsx
import React, { useState, useRef, useCallback, useEffect } from "react";
import { Search, X, ChevronUp, ChevronDown } from "lucide-react";
import api from "../api/client";

const HL = ({ text, query }) => {
  if (!query) return <>{text}</>;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === query.toLowerCase()
          ? <mark key={i} className="bg-primary/30 text-inherit rounded px-0.5">{p}</mark>
          : p
      )}
    </>
  );
};

const ChatSearch = ({ conversationId, onNavigate, onClose }) => {
  const [query,    setQuery]    = useState("");
  const [results,  setResults]  = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [cursor,   setCursor]   = useState(-1);  // which result is focused
  const inputRef   = useRef(null);
  const debounce   = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const search = useCallback(async (q) => {
    if (!q.trim() || !conversationId) { setResults([]); return; }
    setLoading(true);
    try {
      const data = await api.get(
        `/messages/search/${conversationId}?q=${encodeURIComponent(q)}&limit=30`
      );
      setResults(data.messages || []);
      setCursor(data.messages?.length > 0 ? 0 : -1);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => search(val), 300);
  };

  const navigate = useCallback((idx) => {
    const msg = results[idx];
    if (!msg) return;
    onNavigate(msg._id || msg.id, msg.conversationId || conversationId);
  }, [results, onNavigate, conversationId]);

  const prev = () => {
    if (results.length === 0) return;
    const next = cursor <= 0 ? results.length - 1 : cursor - 1;
    setCursor(next);
    navigate(next);
  };

  const next = () => {
    if (results.length === 0) return;
    const n = cursor >= results.length - 1 ? 0 : cursor + 1;
    setCursor(n);
    navigate(n);
  };

  // Navigate to first result automatically when results arrive
  useEffect(() => {
    if (results.length > 0) navigate(0);
  }, [results]); // eslint-disable-line

  const fmt = (createdAt) => {
    if (!createdAt) return "";
    const d = new Date(createdAt);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div className="bg-light-surface dark:bg-[#121212] border-b border-light-border dark:border-[#262626]">
      {/* Search bar */}
      <div className="flex items-center gap-2 px-3 py-2">
        <Search className="w-4 h-4 text-light-muted dark:text-[#A8A8A8] flex-shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleChange}
          placeholder="Search messages…"
          className="flex-1 bg-transparent text-base md:text-sm text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] outline-none"
        />
        {loading && (
          <span className="w-4 h-4 border-2 border-[#0095F6] border-t-transparent rounded-full animate-spin flex-shrink-0" />
        )}
        {results.length > 0 && (
          <span className="text-xs text-light-muted dark:text-dark-muted flex-shrink-0">
            {cursor + 1}/{results.length}
          </span>
        )}
        {results.length > 0 && (
          <>
            <button onClick={prev} className="p-1 rounded-lg hover:bg-light-bg dark:hover:bg-dark-bg text-light-muted dark:text-dark-muted">
              <ChevronUp className="w-4 h-4" />
            </button>
            <button onClick={next} className="p-1 rounded-lg hover:bg-light-bg dark:hover:bg-dark-bg text-light-muted dark:text-dark-muted">
              <ChevronDown className="w-4 h-4" />
            </button>
          </>
        )}
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-light-bg dark:hover:bg-dark-bg text-light-muted dark:text-dark-muted">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Results list (compact preview) */}
      {query && !loading && results.length === 0 && (
        <div className="px-4 pb-3 text-xs text-light-muted dark:text-dark-muted text-center">
          No messages found
        </div>
      )}

      {results.length > 0 && (
        <div className="max-h-48 overflow-y-auto border-t border-light-border/50 dark:border-dark-border/50">
          {results.map((msg, i) => (
            <button
              key={msg._id || msg.id || i}
              type="button"
              onClick={() => { setCursor(i); navigate(i); }}
              className={`w-full text-left px-4 py-2 flex flex-col gap-0.5 transition-colors ${
                i === cursor
                  ? "bg-primary/10 dark:bg-primary/15"
                  : "hover:bg-light-bg dark:hover:bg-dark-bg"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-primary dark:text-secondary truncate">
                  {msg.sender?.displayName || ""}
                </span>
                <span className="text-[10px] text-light-muted dark:text-dark-muted flex-shrink-0">
                  {fmt(msg.createdAt)}
                </span>
              </div>
              <p className="text-xs text-light-main dark:text-dark-main line-clamp-1">
                <HL text={msg.content || ""} query={query} />
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChatSearch;
