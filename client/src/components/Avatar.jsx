// client/src/components/Avatar.jsx
import React, { useState, useEffect } from "react";

const Avatar = ({
  src,
  alt = "User",
  size = 40,
  isOnline = false,
  showStatus = false,
  hasRing = false,
  className = ""
}) => {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  const initials = alt
    ? alt
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "M";

  const avatarContent = src && !imageError ? (
    <img
      src={src}
      alt={alt}
      onError={() => setImageError(true)}
      className="w-full h-full rounded-full object-cover bg-neutral-200 dark:bg-[#262626]"
    />
  ) : (
    <div
      className="w-full h-full rounded-full bg-gradient-to-tr from-[#833AB4] via-[#E1306C] to-[#F77737] text-white flex items-center justify-center font-bold select-none"
      style={{ fontSize: Math.max(10, Math.round(size * 0.36)) }}
    >
      {initials}
    </div>
  );

  return (
    <div
      className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {hasRing ? (
        <div className="w-full h-full rounded-full p-[2px] insta-gradient">
          <div className="w-full h-full rounded-full p-[2px] bg-light-surface dark:bg-black overflow-hidden">
            {avatarContent}
          </div>
        </div>
      ) : (
        <div className="w-full h-full rounded-full overflow-hidden ring-1 ring-black/10 dark:ring-white/10">
          {avatarContent}
        </div>
      )}

      {showStatus && isOnline && (
        <span
          className="absolute bottom-0 right-0 rounded-full border-2 border-light-surface dark:border-black bg-[#1CD14F]"
          style={{
            width: Math.max(10, Math.round(size * 0.26)),
            height: Math.max(10, Math.round(size * 0.26))
          }}
          title="Active now"
        />
      )}
    </div>
  );
};

export default Avatar;
