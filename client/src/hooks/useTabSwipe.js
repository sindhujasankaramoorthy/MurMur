// client/src/hooks/useTabSwipe.js
// Android ViewPager2-style horizontal swipe between primary BottomNav tabs.
import { useRef, useCallback } from "react";
import { haptic } from "../utils/haptics";

const TAB_ROUTES = [
  "/dashboard",
  "/dashboard/friends",
  "/dashboard/discover",
  "/dashboard/requests",
  "/dashboard/profile",
];

const SWIPE_THRESHOLD_PX = 58;
const VELOCITY_THRESHOLD = 0.4;

const isInsideHorizontalInteractive = (target) => {
  let el = target;
  while (el && el !== document.body) {
    const tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (el.classList?.contains("leaflet-container")) return true;
    if (el.scrollWidth > el.clientWidth + 4) {
      const overflowX = window.getComputedStyle(el).overflowX;
      if (overflowX === "auto" || overflowX === "scroll") return true;
    }
    el = el.parentElement;
  }
  return false;
};

export const useTabSwipe = ({ enabled = true, pathname, onNavigate }) => {
  const startRef = useRef(null);

  const currentIdx = TAB_ROUTES.findIndex((r) =>
    r === "/dashboard"
      ? pathname === "/dashboard" || pathname === "/dashboard/chat"
      : pathname === r
  );

  const onTouchStart = useCallback(
    (e) => {
      if (!enabled || currentIdx === -1) return;
      const touch = e.touches?.[0];
      if (!touch || touch.clientX < 20) return;
      if (isInsideHorizontalInteractive(e.target)) return;

      startRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: performance.now(),
        cancelled: false,
      };
    },
    [enabled, currentIdx]
  );

  const onTouchMove = useCallback((e) => {
    const start = startRef.current;
    if (!start || start.cancelled) return;
    const touch = e.touches?.[0];
    if (!touch) return;
    const dy = Math.abs(touch.clientY - start.y);
    const dx = Math.abs(touch.clientX - start.x);
    if (dy > 20 && dy > dx) {
      start.cancelled = true;
    }
  }, []);

  const onTouchEnd = useCallback(
    (e) => {
      const start = startRef.current;
      startRef.current = null;
      if (!start || start.cancelled || currentIdx === -1) return;

      const touch = e.changedTouches?.[0];
      if (!touch) return;

      const dx = touch.clientX - start.x;
      const dy = Math.abs(touch.clientY - start.y);
      if (Math.abs(dx) < 30 || dy > Math.abs(dx) * 0.75) return;

      const elapsed = Math.max(1, performance.now() - start.time);
      const velocity = Math.abs(dx) / elapsed;

      if (Math.abs(dx) >= SWIPE_THRESHOLD_PX || velocity >= VELOCITY_THRESHOLD) {
        // Swipe left -> next tab; Swipe right -> previous tab
        const nextIdx = dx < 0 ? currentIdx + 1 : currentIdx - 1;
        if (nextIdx >= 0 && nextIdx < TAB_ROUTES.length) {
          haptic.light();
          const target = TAB_ROUTES[nextIdx];
          const shouldReplace = target !== "/dashboard" && pathname !== "/dashboard";
          onNavigate(target, { replace: shouldReplace });
        }
      }
    },
    [currentIdx, pathname, onNavigate]
  );

  return {
    handlers: enabled && currentIdx !== -1
      ? { onTouchStart, onTouchMove, onTouchEnd }
      : {},
  };
};

export default useTabSwipe;
