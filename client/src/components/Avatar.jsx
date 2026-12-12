// client/src/components/Avatar.jsx
import React, { useState } from "react";

const Avatar = ({
  src,
  alt = "User",
  size = 40,
  isOnline = false,
  showStatus = false,
  className = ""
}) => {
  const [imageError, setImageError] = useState(false);

  const initials = alt
    ? alt
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "P";

  return (
    <div
      className={`relative inline-block flex-shrink-0 rounded-full ${className}`}
      style={{ width: size, height: size }}
    >
      {src && !imageError ? (
        <img
          src={src}
          alt={alt}
          onError={() => setImageError(true)}
          className="w-full h-full rounded-full object-cover shadow-soft-sm ring-1 ring-black/5 dark:ring-white/10"
        />
      ) : (
        <div className="w-full h-full rounded-full bg-gradient-to-tr from-[#50638F] to-[#8A9BC7] text-white flex items-center justify-center font-medium shadow-soft-sm text-sm">
          {initials}
        </div>
      )}

      {showStatus && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-white dark:border-dark-surface ${
            isOnline ? "bg-emerald-500" : "bg-slate-400"
          }`}
          style={{
            width: Math.max(10, Math.round(size * 0.28)),
            height: Math.max(10, Math.round(size * 0.28))
          }}
          title={isOnline ? "Online" : "Offline"}
        />
      )}
    </div>
  );
};

export default Avatar;
