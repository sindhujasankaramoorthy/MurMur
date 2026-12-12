// client/src/components/PullToRefresh.jsx
// Android Material-style elastic pull-to-refresh container for scrollable lists.
import React, { useRef, useState, useCallback } from "react";
import { RefreshCw } from "lucide-react";
import { haptic } from "../utils/haptics";

const THRESHOLD_PX = 58;
const MAX_PULL_PX = 88;

const getScrollTop = (el) => {
  let node = el;
  while (node && node !== document.body) {
    if (node.scrollTop > 1) return node.scrollTop;
    node = node.parentElement;
  }
  return 0;
};

const PullToRefresh = ({ onRefresh, children, className = "", disabled = false }) => {
  const containerRef = useRef(null);
  const startYRef = useRef(null);
  const pullRef = useRef(0);
  const snappedRef = useRef(false);

  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const handleTouchStart = useCallback(
    (e) => {
      if (disabled || refreshing || !onRefresh) return;
      const el = containerRef.current;
      if (!el || getScrollTop(el) > 1) return;
      const touch = e.touches?.[0];
      if (!touch) return;
      startYRef.current = { y: touch.clientY, x: touch.clientX, active: false };
      pullRef.current = 0;
      snappedRef.current = false;
    },
    [disabled, refreshing, onRefresh]
  );

  const handleTouchMove = useCallback((e) => {
    const start = startYRef.current;
    if (!start) return;
    const el = containerRef.current;
    if (el && getScrollTop(el) > 1) {
      startYRef.current = null;
      pullRef.current = 0;
      setPullY(0);
      return;
    }

    const touch = e.touches?.[0];
    if (!touch) return;

    const dy = touch.clientY - start.y;
    const dx = Math.abs(touch.clientX - start.x);

    if (!start.active) {
      if (dy <= 6 || dx > dy) {
        if (dy < -4 || dx > 12) startYRef.current = null;
        return;
      }
      start.active = true;
    }

    // Damped rubber-band pull
    const damped = Math.min(MAX_PULL_PX, dy * 0.45);
    pullRef.current = damped;
    setPullY(damped);

    if (damped >= THRESHOLD_PX && !snappedRef.current) {
      snappedRef.current = true;
      haptic.light();
    } else if (damped < THRESHOLD_PX && snappedRef.current) {
      snappedRef.current = false;
    }
  }, []);

  const handleTouchEnd = useCallback(async () => {
    const start = startYRef.current;
    const finalPull = pullRef.current;
    startYRef.current = null;
    pullRef.current = 0;

    if (!start || !start.active) {
      setPullY(0);
      return;
    }

    if (finalPull >= THRESHOLD_PX && onRefresh) {
      setRefreshing(true);
      setPullY(46);
      try {
        await Promise.all([
          Promise.resolve(onRefresh()),
          new Promise((r) => setTimeout(r, 420)),
        ]);
      } finally {
        setRefreshing(false);
        setPullY(0);
      }
    } else {
      setPullY(0);
    }
  }, [onRefresh]);

  const progress = Math.min(1, pullY / THRESHOLD_PX);

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={`relative ${className}`}
    >
      {/* Floating Material refresh pill */}
      {(pullY > 4 || refreshing) && (
        <div
          className="pointer-events-none absolute left-0 right-0 top-0 z-30 flex justify-center"
          style={{
            transform: `translate3d(0, ${Math.max(6, pullY - 32)}px, 0)`,
            opacity: refreshing ? 1 : Math.min(1, progress * 1.15),
            transition: pullY === 0 || refreshing ? "all 220ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
          }}
        >
          <div className="w-9 h-9 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-md flex items-center justify-center">
            <RefreshCw
              className={`w-4 h-4 text-primary dark:text-secondary ${refreshing ? "animate-spin" : ""}`}
              style={
                !refreshing
                  ? { transform: `rotate(${Math.round(progress * 270)}deg)` }
                  : undefined
              }
            />
          </div>
        </div>
      )}

      {/* Content */}
      <div
        style={{
          transform: pullY > 0 ? `translate3d(0, ${pullY * 0.35}px, 0)` : "none",
          transition: startYRef.current?.active ? "none" : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default PullToRefresh;
