// client/src/components/MediaLightbox.jsx
import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Download, ExternalLink } from "lucide-react";
import { useSwipeDownDismiss } from "../hooks/useSwipeDownDismiss";

const MediaLightbox = ({ src, type = "image", fileName, onClose }) => {
  const swipeDown = useSwipeDownDismiss({ enabled: Boolean(src), onClose });

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!src) return null;

  const handleDownload = () => {
    const a = document.createElement("a");
    a.href = src;
    a.download = fileName || (type === "image" ? "image" : "video");
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.click();
  };

  return createPortal(
    <div
      className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-150"
      style={{ opacity: swipeDown.opacity }}
      onClick={onClose}
      {...swipeDown.handlers}
    >
      {/* Toolbar */}
      <div
        className="absolute top-4 right-4 flex items-center gap-2 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleDownload}
          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="Download"
        >
          <Download className="w-5 h-5" />
        </button>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="Open in new tab"
          onClick={(e) => e.stopPropagation()}
        >
          <ExternalLink className="w-5 h-5" />
        </a>
        <button
          onClick={onClose}
          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="Close (Esc)"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Media */}
      <div
        className="max-w-5xl max-h-[90vh] w-full h-full flex items-center justify-center"
        style={swipeDown.sheetStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {type === "image" ? (
          <img
            src={src}
            alt={fileName || "Shared image"}
            className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl select-none"
            draggable={false}
          />
        ) : (
          <video
            src={src}
            controls
            autoPlay
            className="max-w-full max-h-[88vh] rounded-xl shadow-2xl"
          >
            Your browser does not support this video format.
          </video>
        )}
      </div>
    </div>,
    document.body
  );
};

export default MediaLightbox;
