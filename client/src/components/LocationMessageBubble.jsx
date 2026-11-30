// client/src/components/LocationMessageBubble.jsx
import React, { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import { Navigation, Square, ExternalLink } from "lucide-react";

// Lazy icon creation — avoids module-scope Leaflet calls before full init
let _pinIcon = null;
let _liveIcon = null;
const getPinIcon = () => {
  if (!_pinIcon) _pinIcon = L.divIcon({
    html: `<div style="font-size:24px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.4))">📍</div>`,
    className: "", iconSize: [24, 24], iconAnchor: [12, 24]
  });
  return _pinIcon;
};
const getLiveIcon = () => {
  if (!_liveIcon) _liveIcon = L.divIcon({
    html: `<div style="font-size:22px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.5))">🔴</div>`,
    className: "", iconSize: [22, 22], iconAnchor: [11, 11]
  });
  return _liveIcon;
};

// Moves the map view without animation to follow live location
const LiveRecenter = ({ lat, lng }) => {
  const map  = useMap();
  const prev = useRef(null);
  useEffect(() => {
    const key = `${lat},${lng}`;
    if (prev.current === key) return;
    prev.current = key;
    map.setView([lat, lng], map.getZoom(), { animate: true, duration: 0.5 });
  }, [lat, lng, map]);
  return null;
};

const LocationMessageBubble = ({ message, isMe, conversationId, onStop }) => {
  const loc = message.locationData;

  // All hooks must be declared before any early return (Rules of Hooks)
  const initialLat = loc?.lat ?? 0;
  const initialLng = loc?.lng ?? 0;
  const [lat, setLat] = useState(initialLat);
  const [lng, setLng] = useState(initialLng);
  const [stopped, setStopped] = useState(loc?.stopped || false);

  useEffect(() => {
    if (!loc || typeof loc.lat !== "number") return;
    setLat(loc.lat);
    setLng(loc.lng);
    setStopped(loc.stopped || false);
  }, [loc?.lat, loc?.lng, loc?.stopped]);

  // Guard after all hooks
  if (!loc || typeof loc.lat !== "number") return null;

  // Check if live location has expired
  const isExpired = loc.expiresAt ? new Date(loc.expiresAt) < new Date() : false;
  const isActive  = loc.isLive && !stopped && !isExpired;

  const openInMaps = () => {
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, "_blank", "noopener");
  };

  const handleStop = () => {
    setStopped(true);
    onStop?.(message.id, conversationId);
  };

  const durationLabel = () => {
    if (!loc.duration) return "";
    if (loc.duration === 900)  return "15 min";
    if (loc.duration === 3600) return "1 hour";
    if (loc.duration === 28800) return "8 hours";
    return "";
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-light-border/40 dark:border-dark-border/40 w-56 sm:w-64 shadow-soft">

      {/* Map — explicit px height so Leaflet tiles render on init */}
      <div className="relative" style={{ height: 128 }}>
        <MapContainer
          key={`bubble-${message.id}`}
          center={[lat, lng]}
          zoom={15}
          style={{ height: "128px", width: "100%" }}
          zoomControl={false}
          attributionControl={false}
          dragging={false}
          scrollWheelZoom={false}
          doubleClickZoom={false}
          touchZoom={false}
          keyboard={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Marker
            position={[lat, lng]}
            icon={isActive ? getLiveIcon() : getPinIcon()}
          />
          {isActive && <LiveRecenter lat={lat} lng={lng} />}
        </MapContainer>

        {/* Live badge */}
        {isActive && (
          <div className="absolute top-2 left-2 z-[1000] flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold shadow">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE {durationLabel() && `· ${durationLabel()}`}
          </div>
        )}

        {/* Stopped / expired badge */}
        {loc.isLive && (stopped || isExpired) && (
          <div className="absolute top-2 left-2 z-[1000] px-2 py-0.5 rounded-full bg-black/50 text-white text-[10px] font-semibold">
            {isExpired ? "Expired" : "Stopped"}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-light-surface dark:bg-dark-sidebar px-3 py-2 space-y-1.5">
        {loc.label && (
          <p className="text-xs text-light-muted dark:text-dark-muted truncate leading-snug">
            <Navigation className="inline w-3 h-3 mr-1 text-primary" />
            {loc.label}
          </p>
        )}

        <div className="flex items-center gap-1.5">
          <button
            onClick={openInMaps}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold transition-colors"
          >
            <ExternalLink className="w-3 h-3" /> Open in Maps
          </button>

          {/* Stop sharing — only shown to the sender for active live locations */}
          {isMe && isActive && (
            <button
              onClick={handleStop}
              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-semibold transition-colors"
              title="Stop sharing"
            >
              <Square className="w-3 h-3 fill-current" /> Stop
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LocationMessageBubble;
