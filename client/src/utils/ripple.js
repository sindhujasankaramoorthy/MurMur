// client/src/utils/ripple.js
// Soft Material-style touch ripple helper that attaches an expanding ink wave
// without changing component layout or colors.

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Spawns a subtle Material ripple inside `event.currentTarget` at the pointer/touch point.
 * Ensure the target element has `relative overflow-hidden` (or `ripple-surface` class).
 */
export const triggerRipple = (e) => {
  if (prefersReducedMotion()) return;
  const target = e?.currentTarget;
  if (!target || target.disabled) return;

  const rect = target.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const size = Math.max(rect.width, rect.height) * 1.8;
  let clientX = rect.left + rect.width / 2;
  let clientY = rect.top + rect.height / 2;

  if (e.touches && e.touches[0]) {
    clientX = e.touches[0].clientX;
    clientY = e.touches[0].clientY;
  } else if (typeof e.clientX === "number" && (e.clientX !== 0 || e.clientY !== 0)) {
    clientX = e.clientX;
    clientY = e.clientY;
  }

  const x = clientX - rect.left - size / 2;
  const y = clientY - rect.top - size / 2;

  const span = document.createElement("span");
  span.className = "murmur-ripple";
  span.style.width = `${size}px`;
  span.style.height = `${size}px`;
  span.style.left = `${x}px`;
  span.style.top = `${y}px`;

  target.appendChild(span);
  window.setTimeout(() => {
    span.remove();
  }, 520);
};
