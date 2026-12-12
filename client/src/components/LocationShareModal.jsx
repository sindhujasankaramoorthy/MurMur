// client/src/components/LocationShareModal.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import { X, MapPin, Search, Navigation, Clock, Loader2, AlertCircle } from "lucide-react";
import { useChat } from "../context/ChatContext";
import { useSwipeDownDismiss } from "../hooks/useSwipeDownDismiss";

// Lazy icon — avoid module-scope Leaflet call before full init
let _modalPinIcon = null;
const getModalPinIcon = () => {
  if (!_modalPinIcon) _modalPinIcon = L.divIcon({
    html: `<div style="font-size:28px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4))">📍</div>`,
    className: "", iconSize: [28, 28], iconAnchor: [14, 28]
  });
  return _modalPinIcon;
};

const DURATION_OPTIONS = [
  { label: "One-time",  value: 0,     icon: "📌" },
  { label: "15 min",    value: 900,   icon: "⏱" },
  { label: "1 hour",    value: 3600,  icon: "🕐" },
  { label: "8 hours",   value: 28800, icon: "🕗" }
];

// Inner component that re-centers the map when position changes
const MapRecenter = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => { if (lat && lng) map.setView([lat, lng], 15, { animate: true }); }, [lat, lng, map]);
  return null;
};

const LocationShareModal = ({ conversationId, onClose }) => {
  const { sendMessage } = useChat();

  const [tab,           setTab]           = useState("current"); // "current" | "search"
  const [position,      setPosition]      = useState(null);      // { lat, lng, label, accuracy }
  const [locating,      setLocating]      = useState(false);
  const [locError,      setLocError]      = useState("");
  const [searchQuery,   setSearchQuery]   = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching,     setSearching]     = useState(false);
  const [duration,      setDuration]      = useState(0);
  const searchTimer = useRef(null);

  // Get current location
  const fetchCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocError("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    setLocError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = pos.coords.accuracy;
        // Reverse geocode with Nominatim
        let label = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        try {
          const res  = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16`,
            { headers: { "Accept-Language": "en" } }
          );
          const data = await res.json();
          if (data.display_name) label = data.display_name.split(",").slice(0, 3).join(", ");
        } catch { /* use coordinate fallback */ }
        setPosition({ lat, lng, label, accuracy });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setLocError(
          err.code === 1 ? "Location access denied. Please allow location in your browser settings."
          : err.code === 2 ? "Location unavailable. Try again."
          : "Location request timed out."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    if (tab === "current") fetchCurrentLocation();
  }, [tab, fetchCurrentLocation]);

  // Place search (Nominatim)
  const handleSearchChange = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    clearTimeout(searchTimer.current);
    if (!q.trim()) { setSearchResults([]); return; }
    searchTimer.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res  = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`,
          { headers: { "Accept-Language": "en" } }
        );
        const data = await res.json();
        setSearchResults(data.map((r) => ({
          lat:   parseFloat(r.lat),
          lng:   parseFloat(r.lon),
          label: r.display_name.split(",").slice(0, 3).join(", ")
        })));
      } catch { setSearchResults([]); }
      finally   { setSearching(false); }
    }, 500);
  };

  const selectResult = (result) => {
    setPosition(result);
    setSearchResults([]);
    setSearchQuery(result.label);
  };

  const handleShare = () => {
    if (!position) return;
    const isLive    = duration > 0;
    const expiresAt = isLive ? new Date(Date.now() + duration * 1000).toISOString() : undefined;
    sendMessage(conversationId, {
      type:         "location",
      text:         position.label || "",
      locationData: {
        lat:      position.lat,
        lng:      position.lng,
        label:    position.label || "",
        accuracy: position.accuracy,
        isLive,
        duration: isLive ? duration : undefined,
        expiresAt
      }
    });
    onClose();
  };

  const swipeDown = useSwipeDownDismiss({ enabled: true, onClose });

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
      style={{ opacity: swipeDown.opacity }}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-light-surface dark:bg-dark-sidebar rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-android-sheet"
        style={swipeDown.sheetStyle}
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div
          {...swipeDown.handlers}
          className="flex items-center justify-between px-5 py-4 border-b border-light-border dark:border-dark-border flex-shrink-0 cursor-grab active:cursor-grabbing"
        >
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" />
            <span className="font-bold text-light-main dark:text-dark-main">Share Location</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-light-bg dark:hover:bg-dark-bg text-light-muted dark:text-dark-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-5 pt-4 flex-shrink-0">
          {["current", "search"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                tab === t
                  ? "bg-primary text-white shadow"
                  : "text-light-muted dark:text-dark-muted hover:bg-light-bg dark:hover:bg-dark-bg"
              }`}
            >
              {t === "current" ? "📍 Current Location" : "🔍 Search Place"}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">

          {/* Current location tab */}
          {tab === "current" && (
            <div className="p-4 space-y-3">
              {locating && (
                <div className="flex items-center justify-center gap-2 py-8 text-light-muted dark:text-dark-muted">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm">Getting your location…</span>
                </div>
              )}
              {locError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{locError}</span>
                </div>
              )}
              {!locating && !locError && position && (
                <>
                  {/* Map — inline px height so Leaflet can read it at init time */}
                  <div className="rounded-2xl overflow-hidden border border-light-border dark:border-dark-border" style={{ height: 192 }}>
                    <MapContainer
                      key={`${position.lat},${position.lng}`}
                      center={[position.lat, position.lng]}
                      zoom={15}
                      style={{ height: "192px", width: "100%" }}
                      zoomControl={false}
                      attributionControl={false}
                    >
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <Marker position={[position.lat, position.lng]} icon={getModalPinIcon()} />
                    </MapContainer>
                  </div>
                  {/* Label */}
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-light-bg dark:bg-dark-bg">
                    <Navigation className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-light-main dark:text-dark-main leading-snug">{position.label}</p>
                  </div>
                  {/* Retry */}
                  <button
                    onClick={fetchCurrentLocation}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Navigation className="w-3 h-3" /> Refresh location
                  </button>
                </>
              )}
            </div>
          )}

          {/* Search tab */}
          {tab === "search" && (
            <div className="p-4 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-light-muted dark:text-dark-muted" />
                <input
                  value={searchQuery}
                  onChange={handleSearchChange}
                  placeholder="Search for a place…"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-light-muted" />}
              </div>

              {/* Search results */}
              {searchResults.length > 0 && (
                <div className="rounded-xl overflow-hidden border border-light-border dark:border-dark-border">
                  {searchResults.map((r, i) => (
                    <button
                      key={i}
                      onClick={() => selectResult(r)}
                      className="w-full flex items-start gap-3 px-4 py-3 hover:bg-light-bg dark:hover:bg-dark-bg text-left transition-colors border-b border-light-border/50 dark:border-dark-border/50 last:border-0"
                    >
                      <MapPin className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-light-main dark:text-dark-main leading-snug">{r.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Selected place preview — explicit px height so tiles render */}
              {position && tab === "search" && (
                <div className="rounded-2xl overflow-hidden border border-light-border dark:border-dark-border" style={{ height: 160 }}>
                  <MapContainer
                    key={`search-${position.lat},${position.lng}`}
                    center={[position.lat, position.lng]}
                    zoom={15}
                    style={{ height: "160px", width: "100%" }}
                    zoomControl={false}
                    attributionControl={false}
                  >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker position={[position.lat, position.lng]} icon={getModalPinIcon()} />
                  </MapContainer>
                </div>
              )}
            </div>
          )}

          {/* Duration picker */}
          {position && (
            <div className="px-4 pb-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-light-muted dark:text-dark-muted uppercase tracking-wide">
                <Clock className="w-3.5 h-3.5" /> Live Location Duration
              </div>
              <div className="grid grid-cols-4 gap-2">
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setDuration(opt.value)}
                    className={`flex flex-col items-center gap-1 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                      duration === opt.value
                        ? "bg-primary text-white border-primary shadow"
                        : "border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:bg-light-bg dark:hover:bg-dark-bg"
                    }`}
                  >
                    <span className="text-base">{opt.icon}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Share button */}
        <div className="px-5 pb-6 pt-3 flex-shrink-0 border-t border-light-border dark:border-dark-border">
          <button
            onClick={handleShare}
            disabled={!position}
            className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all ${
              position
                ? "bg-primary text-white hover:bg-primary-hover shadow active:scale-95"
                : "bg-light-border dark:bg-dark-border text-light-muted cursor-not-allowed"
            }`}
          >
            {duration > 0 ? `Share Live Location (${DURATION_OPTIONS.find(o => o.value === duration)?.label})` : "Share Location"}
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
};

export default LocationShareModal;
