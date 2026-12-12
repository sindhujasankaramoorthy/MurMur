// client/src/utils/haptics.js
// Lightweight Android/PWA haptic feedback utility using navigator.vibrate.
// Silently no-ops on unsupported browsers (e.g., desktop/iOS Safari) or when disabled.

const HAPTICS_KEY = "murmur-haptics-enabled";

export const isHapticsEnabled = () => {
  try {
    const val = localStorage.getItem(HAPTICS_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
};

export const setHapticsEnabled = (enabled) => {
  try {
    localStorage.setItem(HAPTICS_KEY, enabled ? "true" : "false");
  } catch {}
};

const trigger = (pattern) => {
  if (!isHapticsEnabled()) return;
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore vibration errors (e.g., before user gesture)
  }
};

export const haptic = {
  /** Subtle 10ms tick for tab switches, button taps, and pull-to-refresh thresholds */
  light: () => trigger(10),
  /** Medium 18ms bump for swipe-to-reply snap, long-press, and edge swipe-back */
  medium: () => trigger(18),
  /** Stronger 28ms pulse for destructive confirmations */
  heavy: () => trigger(28),
  /** Double-pulse for message sent, double-tap heart, or success states */
  success: () => trigger([10, 28, 16]),
  /** Triple-pulse for errors or failed actions */
  error: () => trigger([20, 40, 20, 40, 28]),
};

export default haptic;
