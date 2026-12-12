// client/src/hooks/useSwipeBack.js
// Android-style left-edge swipe-right gesture to navigate back with live drag follow & haptic snap.
import { useRef, useState, useCallback } from "react";
import { haptic } from "../utils/haptics";

const EDGE_ZONE_PX = 28;
const TRIGGER_DISTANCE_PX = 88;
const TRIGGER_VELOCITY = 0.45; // px/ms

export const useSwipeBack = ({ enabled = true, onBack }) => {
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startRef = useRef(null);
  const currentXRef = useRef(0);
  const snappedRef = useRef(false);

  const onTouchStart = useCallback(
    (e) => {
      if (!enabled || !onBack) return;
      const touch = e.touches?.[0];
      if (!touch || touch.clientX > EDGE_ZONE_PX) return;

      startRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: performance.now(),
        locked: false,
      };
      currentXRef.current = 0;
      snappedRef.current = false;
    },
    [enabled, onBack]
  );

  const onTouchMove = useCallback((e) => {
    const start = startRef.current;
    if (!start) return;
    const touch = e.touches?.[0];
    if (!touch) return;

    const dx = touch.clientX - start.x;
    const dy = Math.abs(touch.clientY - start.y);

    if (!start.locked) {
      if (dy > 14 && dy > dx) {
        startRef.current = null;
        return;
      }
      if (dx > 10 && dx > dy * 1.3) {
        start.locked = true;
        setIsDragging(true);
      } else {
        return;
      }
    }

    const clamped = Math.max(0, Math.min(window.innerWidth * 0.85, dx));
    currentXRef.current = clamped;
    setDragX(clamped);

    if (clamped >= TRIGGER_DISTANCE_PX && !snappedRef.current) {
      snappedRef.current = true;
      haptic.medium();
    } else if (clamped < TRIGGER_DISTANCE_PX && snappedRef.current) {
      snappedRef.current = false;
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    const start = startRef.current;
    const finalX = currentXRef.current;
    startRef.current = null;
    currentXRef.current = 0;
    setIsDragging(false);

    if (!start || !start.locked) {
      setDragX(0);
      return;
    }

    const elapsed = Math.max(1, performance.now() - start.time);
    const velocity = finalX / elapsed;

    if (finalX >= TRIGGER_DISTANCE_PX || (finalX >= 45 && velocity >= TRIGGER_VELOCITY)) {
      if (!snappedRef.current) haptic.medium();
      setDragX(0);
      onBack?.();
    } else {
      setDragX(0);
    }
  }, [onBack]);

  const progress = Math.min(1, dragX / (window?.innerWidth ? window.innerWidth * 0.6 : 240));

  const containerStyle =
    dragX > 0
      ? {
          transform: `translate3d(${dragX}px, 0, 0)`,
          transition: isDragging ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
          boxShadow: "-8px 0 28px rgba(0, 0, 0, 0.22)",
        }
      : {
          transition: isDragging ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        };

  return {
    dragX,
    progress,
    isDragging,
    containerStyle,
    handlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel: onTouchEnd,
    },
  };
};

export default useSwipeBack;
