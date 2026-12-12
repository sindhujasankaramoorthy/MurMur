// client/src/hooks/useSwipeDownDismiss.js
// Swipe-down gesture for modals, bottom sheets, and MediaLightbox.
import { useRef, useState, useCallback } from "react";
import { haptic } from "../utils/haptics";

const TRIGGER_Y_PX = 95;
const TRIGGER_VELOCITY = 0.5;

export const useSwipeDownDismiss = ({ enabled = true, onClose, threshold = TRIGGER_Y_PX }) => {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startRef = useRef(null);
  const currentYRef = useRef(0);
  const snappedRef = useRef(false);

  const isScrollAtTop = (target) => {
    let el = target;
    while (el && el !== document.body) {
      if (el.scrollHeight > el.clientHeight + 2) {
        const overflowY = window.getComputedStyle(el).overflowY;
        if (overflowY === "auto" || overflowY === "scroll") {
          if (el.scrollTop > 2) return false;
        }
      }
      el = el.parentElement;
    }
    return true;
  };

  const onTouchStart = useCallback(
    (e) => {
      if (!enabled || !onClose) return;
      const touch = e.touches?.[0];
      if (!touch) return;
      if (!isScrollAtTop(e.target)) return;

      startRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: performance.now(),
        locked: false,
      };
      currentYRef.current = 0;
      snappedRef.current = false;
    },
    [enabled, onClose]
  );

  const onTouchMove = useCallback(
    (e) => {
      const start = startRef.current;
      if (!start) return;
      const touch = e.touches?.[0];
      if (!touch) return;

      const dy = touch.clientY - start.y;
      const dx = Math.abs(touch.clientX - start.x);

      if (!start.locked) {
        if (dx > 14 && dx > dy) {
          startRef.current = null;
          return;
        }
        if (dy > 10 && dy > dx * 1.2) {
          start.locked = true;
          setIsDragging(true);
        } else if (dy < -8) {
          startRef.current = null;
          return;
        } else {
          return;
        }
      }

      const clamped = Math.max(0, dy);
      currentYRef.current = clamped;
      setDragY(clamped);

      if (clamped >= threshold && !snappedRef.current) {
        snappedRef.current = true;
        haptic.light();
      } else if (clamped < threshold && snappedRef.current) {
        snappedRef.current = false;
      }
    },
    [threshold]
  );

  const onTouchEnd = useCallback(() => {
    const start = startRef.current;
    const finalY = currentYRef.current;
    startRef.current = null;
    currentYRef.current = 0;
    setIsDragging(false);

    if (!start || !start.locked) {
      setDragY(0);
      return;
    }

    const elapsed = Math.max(1, performance.now() - start.time);
    const velocity = finalY / elapsed;

    if (finalY >= threshold || (finalY >= 45 && velocity >= TRIGGER_VELOCITY)) {
      if (!snappedRef.current) haptic.light();
      setDragY(0);
      onClose?.();
    } else {
      setDragY(0);
    }
  }, [onClose, threshold]);

  const opacity = dragY > 0 ? Math.max(0.25, 1 - dragY / 320) : 1;

  const sheetStyle =
    dragY > 0
      ? {
          transform: `translate3d(0, ${dragY}px, 0)`,
          transition: isDragging ? "none" : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }
      : {
          transition: isDragging ? "none" : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        };

  return {
    dragY,
    opacity,
    isDragging,
    sheetStyle,
    handlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel: onTouchEnd,
    },
  };
};

export default useSwipeDownDismiss;
