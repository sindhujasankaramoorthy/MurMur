// client/src/components/ChatCustomizerModal.jsx
import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Check, RotateCcw, Sparkles, Image as ImageIcon, X } from "lucide-react";
import { useChat, PRESET_BUBBLE_COLORS, PRESET_WALLPAPERS } from "../context/ChatContext";
import { useSwipeDownDismiss } from "../hooks/useSwipeDownDismiss";

export const ChatCustomizerView = ({ isModal = false, onClose = () => {} }) => {
  const { chatCustomization, updateChatCustomization, resetChatCustomization } = useChat();

  // Local draft state for live preview before saving / applying
  const [draftColor, setDraftColor] = useState(chatCustomization.bubbleColor);
  const [draftWallpaperId, setDraftWallpaperId] = useState(chatCustomization.wallpaperId);
  const [customUrl, setCustomUrl] = useState(chatCustomization.customWallpaperUrl || "");
  const [savedSuccess, setSavedSuccess] = useState(false);

  const selectedWallpaperObj =
    PRESET_WALLPAPERS.find((w) => w.id === draftWallpaperId) || PRESET_WALLPAPERS[0];

  const handleApply = () => {
    updateChatCustomization({
      bubbleColor: draftColor,
      wallpaperId: draftWallpaperId,
      customWallpaperUrl: customUrl
    });
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      if (isModal) onClose();
    }, 800);
  };

  const handleReset = () => {
    resetChatCustomization();
    setDraftColor("#50638F");
    setDraftWallpaperId("none");
    setCustomUrl("");
  };

  return (
    <div className="space-y-6">
      {isModal && (
        <div className="flex items-center justify-between pb-3 border-b border-light-border dark:border-dark-border">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <h3 className="text-base font-bold text-light-main dark:text-dark-main">
              Chat Customization
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-light-muted hover:text-light-main"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* 1. Live Chat Preview */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-2">
          Live Preview
        </label>
        <div
          className={`h-48 rounded-2xl p-4 flex flex-col justify-between border border-light-border dark:border-dark-border shadow-soft overflow-hidden transition-all relative ${
            customUrl ? "" : selectedWallpaperObj.bgClass
          }`}
          style={{
            backgroundImage: customUrl ? `url(${customUrl})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        >
          {/* Overlay to ensure text readability */}
          <div className="absolute inset-0 bg-black/5 dark:bg-black/20 pointer-events-none" />

          {/* Sample Received Message */}
          <div className="flex items-start gap-2 relative z-10 max-w-[80%]">
            <div className="w-7 h-7 rounded-full bg-slate-300 dark:bg-slate-700 flex-shrink-0" />
            <div className="px-3 py-2 rounded-2xl rounded-bl-sm bg-[#EEEEF3] dark:bg-[#303648] text-[#292B35] dark:text-[#F5F5FA] text-xs shadow-soft-sm">
              <p>Hey! How does this wallpaper and bubble tone look?</p>
              <span className="text-[9px] text-light-muted dark:text-dark-muted block mt-0.5">10:45 AM</span>
            </div>
          </div>

          {/* Sample Sent Message (with selected swatch) */}
          <div className="flex justify-end relative z-10">
            <div
              className="px-3.5 py-2 rounded-2xl rounded-br-sm text-white text-xs shadow-soft-sm max-w-[80%]"
              style={{ backgroundColor: draftColor }}
            >
              <p>Loving this color palette! It feels clean and modern ✨</p>
              <span className="text-[9px] text-white/80 block mt-0.5 text-right">10:46 AM ✓✓</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Circular Color Swatches */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-2.5">
          Sent Bubble Color
        </label>
        <div className="flex flex-wrap items-center gap-3">
          {PRESET_BUBBLE_COLORS.map((swatch) => {
            const isSelected = draftColor.toLowerCase() === swatch.color.toLowerCase();
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setDraftColor(swatch.color)}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all transform hover:scale-110 relative shadow-soft-sm ${
                  isSelected ? "ring-2 ring-offset-2 ring-primary dark:ring-offset-dark-surface scale-105" : ""
                }`}
                style={{ backgroundColor: swatch.color }}
                title={swatch.name}
              >
                {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Wallpaper Gallery */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-2.5">
          Wallpaper Gallery
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          {PRESET_WALLPAPERS.map((wp) => {
            const isSelected = draftWallpaperId === wp.id && !customUrl;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  setDraftWallpaperId(wp.id);
                  setCustomUrl("");
                }}
                className={`h-16 rounded-xl border flex flex-col items-center justify-center p-1 relative transition-all group overflow-hidden ${
                  isSelected
                    ? "border-primary ring-2 ring-primary/40 shadow-soft"
                    : "border-light-border dark:border-dark-border hover:border-primary/50"
                }`}
              >
                <div
                  className="w-full h-full rounded-lg flex items-center justify-center text-[10px] font-semibold text-light-main dark:text-dark-main"
                  style={{ background: wp.preview }}
                >
                  {isSelected && (
                    <div className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center shadow-soft">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}
                </div>
                <span className="text-[10px] font-medium text-light-muted dark:text-dark-muted truncate mt-1">
                  {wp.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Choose Custom Photo / URL */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
          Custom Photo Wallpaper (URL)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder="https://images.unsplash.com/photo-..."
            className="flex-1 py-2 px-3 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border/60 dark:border-dark-border/60 text-xs text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          {customUrl && (
            <button
              onClick={() => setCustomUrl("")}
              className="px-2.5 py-1 text-xs text-light-muted hover:text-rose-500 font-semibold"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Action Buttons: Reset & Apply */}
      <div className="flex items-center justify-between pt-2 border-t border-light-border/60 dark:border-dark-border/60">
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main hover:bg-light-bg dark:hover:bg-dark-bg transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to Default</span>
        </button>

        <button
          type="button"
          onClick={handleApply}
          className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all transform active:scale-95 flex items-center gap-1.5"
        >
          {savedSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>Applied!</span>
            </>
          ) : (
            <span>Apply Theme</span>
          )}
        </button>
      </div>
    </div>
  );
};

export const ChatCustomizerModal = ({ isOpen, onClose }) => {
  const swipeDown = useSwipeDownDismiss({ enabled: isOpen, onClose });
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
      style={{ opacity: swipeDown.opacity }}
      onClick={onClose}
      {...swipeDown.handlers}
    >
      <div
        className="bg-light-surface dark:bg-dark-surface rounded-3xl max-w-lg w-full p-6 border border-light-border dark:border-dark-border shadow-soft-lg animate-android-sheet max-h-[90vh] overflow-y-auto"
        style={swipeDown.sheetStyle}
        onClick={(e) => e.stopPropagation()}
      >
        <ChatCustomizerView isModal={true} onClose={onClose} />
      </div>
    </div>,
    document.body
  );
};

export default ChatCustomizerModal;
