// client/src/components/ChatCustomizerModal.jsx
import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Check, RotateCcw, Sparkles, X } from "lucide-react";
import { useChat, PRESET_BUBBLE_COLORS, PRESET_WALLPAPERS } from "../context/ChatContext";

export const ChatCustomizerView = ({ isModal = false, onClose = () => {} }) => {
  const { chatCustomization, updateChatCustomization, resetChatCustomization } = useChat();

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
    setDraftColor(PRESET_BUBBLE_COLORS[0].color);
    setDraftWallpaperId("none");
    setCustomUrl("");
  };

  return (
    <div className="space-y-5">
      {isModal && (
        <div className="flex items-center justify-between pb-3 border-b border-light-border dark:border-[#262626]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#E1306C]" />
            <h3 className="text-base font-bold text-light-main dark:text-white">
              Chat Theme
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-light-muted dark:text-[#A8A8A8] hover:text-light-main dark:hover:text-white hover:bg-black/5 dark:hover:bg-[#262626]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* 1. Live Chat Preview */}
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-light-muted dark:text-[#A8A8A8] mb-2">
          Live Preview
        </label>
        <div
          className={`h-44 rounded-2xl p-4 flex flex-col justify-between border border-light-border dark:border-[#262626] overflow-hidden transition-all relative ${
            customUrl ? "" : selectedWallpaperObj.bgClass
          }`}
          style={{
            backgroundImage: customUrl ? `url(${customUrl})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        >
          <div className="absolute inset-0 bg-black/5 dark:bg-black/20 pointer-events-none" />

          <div className="flex items-start gap-2 relative z-10 max-w-[80%]">
            <div className="w-7 h-7 rounded-full bg-neutral-300 dark:bg-[#363636] flex-shrink-0" />
            <div className="px-3 py-2 rounded-[20px] rounded-bl-md bg-[#EFEFEF] dark:bg-[#262626] text-light-main dark:text-white text-xs shadow-soft-sm">
              <p>Hey! How does this theme look?</p>
            </div>
          </div>

          <div className="flex justify-end relative z-10">
            <div
              className="px-3.5 py-2 rounded-[20px] rounded-br-md text-white text-xs shadow-soft-sm max-w-[80%]"
              style={{ background: draftColor }}
            >
              <p>Loving this Instagram dark vibe ✨</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Circular Color Swatches */}
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-light-muted dark:text-[#A8A8A8] mb-2.5">
          Sent Bubble Color
        </label>
        <div className="flex flex-wrap items-center gap-2.5">
          {PRESET_BUBBLE_COLORS.map((swatch) => {
            const isSelected = draftColor.toLowerCase() === swatch.color.toLowerCase();
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setDraftColor(swatch.color)}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all transform hover:scale-110 relative shadow-soft-sm ${
                  isSelected ? "ring-2 ring-offset-2 ring-[#0095F6] dark:ring-offset-[#121212] scale-105" : ""
                }`}
                style={{ background: swatch.color }}
                title={swatch.name}
              >
                {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Wallpaper Gallery (thumbnail + clean label below, never clipped) */}
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-light-muted dark:text-[#A8A8A8] mb-2.5">
          Background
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
                className={`rounded-xl border p-1.5 flex flex-col items-center gap-1.5 transition-all ${
                  isSelected
                    ? "border-[#0095F6] ring-1 ring-[#0095F6] bg-[#0095F6]/5"
                    : "border-light-border dark:border-[#262626] hover:border-neutral-400 dark:hover:border-[#363636]"
                }`}
              >
                <div
                  className="w-full h-11 rounded-lg flex items-center justify-center border border-black/10 dark:border-white/10"
                  style={{ background: wp.preview }}
                >
                  {isSelected && (
                    <div className="w-5 h-5 rounded-full bg-[#0095F6] text-white flex items-center justify-center shadow">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}
                </div>
                <span className="text-[10px] font-medium text-light-muted dark:text-[#A8A8A8] truncate w-full text-center">
                  {wp.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Custom Photo URL */}
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-light-muted dark:text-[#A8A8A8] mb-1.5">
          Custom Background URL
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder="https://images.unsplash.com/photo-..."
            className="flex-1 py-2 px-3 rounded-xl bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-xs text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none focus:border-[#0095F6]"
          />
          {customUrl && (
            <button
              type="button"
              onClick={() => setCustomUrl("")}
              className="px-2.5 py-1 text-xs text-light-muted hover:text-[#FF3040] font-semibold"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-light-border/60 dark:border-[#262626]">
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-light-muted dark:text-[#A8A8A8] hover:text-light-main dark:hover:text-white hover:bg-black/5 dark:hover:bg-[#262626] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={handleApply}
          className="px-5 py-2 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-all active:scale-95 flex items-center gap-1.5"
        >
          {savedSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>Applied</span>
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
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-light-surface dark:bg-[#1C1C1E] rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 border-t sm:border border-light-border dark:border-[#262626] shadow-soft-lg animate-in fade-in zoom-in-95 duration-150 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <ChatCustomizerView isModal={true} onClose={onClose} />
      </div>
    </div>,
    document.body
  );
};

export default ChatCustomizerModal;
