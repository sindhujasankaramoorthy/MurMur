// client/src/hooks/useBackClose.js
import { useEffect, useRef } from "react";

/**
 * Coordinates hardware/browser Back dismissal across all modals/sheets/popovers
 * using a single LIFO overlay stack and one top history sentinel (`__murmurOverlay`).
 * Eliminates async `history.back()` races when modals swap or close to navigate.
 */
let overlayStack = [];
let nextEntryId = 1;
let pendingBackMicrotask = false;
let globalListenerAttached = false;

const hasSentinelOnTop = () => Boolean(window.history.state?.__murmurOverlay);

const pushSentinel = () => {
  if (hasSentinelOnTop()) return;
  window.history.pushState(
    { ...(window.history.state || {}), __murmurOverlay: true },
    "",
    window.location.href
  );
};

const ensureGlobalListener = () => {
  if (globalListenerAttached || typeof window === "undefined") return;
  globalListenerAttached = true;

  window.addEventListener("popstate", () => {
    if (overlayStack.length === 0) return;
    if (!hasSentinelOnTop()) {
      const top = overlayStack.pop();
      if (top) {
        top.closedByPopState = true;
        top.onClose?.();
        if (overlayStack.length > 0) {
          pushSentinel();
        }
      }
    }
  });
};

const scheduleSentinelPop = () => {
  if (pendingBackMicrotask) return;
  pendingBackMicrotask = true;
  queueMicrotask(() => {
    pendingBackMicrotask = false;
    if (overlayStack.length === 0 && hasSentinelOnTop()) {
      window.history.back();
    }
  });
};

/**
 * Call right before `navigate(...)` when closing an overlay directly into a route transition.
 * Returns `true` if the route navigation should replace the active `__murmurOverlay` entry.
 */
export const consumeOverlayForNavigate = () => {
  overlayStack = [];
  pendingBackMicrotask = false;
  return hasSentinelOnTop();
};

export const useBackClose = (isOpen, onClose) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    ensureGlobalListener();

    const entry = {
      id: nextEntryId++,
      closedByPopState: false,
      onClose: () => onCloseRef.current?.()
    };

    overlayStack.push(entry);
    pushSentinel();

    return () => {
      const idx = overlayStack.findIndex((item) => item.id === entry.id);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
      }
      if (!entry.closedByPopState && overlayStack.length === 0 && hasSentinelOnTop()) {
        scheduleSentinelPop();
      }
    };
  }, [isOpen]);
};
