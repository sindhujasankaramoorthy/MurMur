// client/src/components/EditProfileModal.jsx
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Camera,
  Check,
  AlertCircle,
  Sparkles,
  Link as LinkIcon,
  Upload,
  User,
  AtSign,
  FileText
} from "lucide-react";
import Avatar from "./Avatar";
import { PRESET_AVATARS, presetToDataUrl } from "../data/avatars";
import { useSwipeDownDismiss } from "../hooks/useSwipeDownDismiss";

const EditProfileModal = ({ isOpen, onClose, currentUser, onSave }) => {
  const [displayName, setDisplayName] = useState(currentUser?.displayName || "");
  const [username, setUsername] = useState(currentUser?.username || "");
  const [bio, setBio] = useState(currentUser?.bio || "");
  const [statusMessage, setStatusMessage] = useState(currentUser?.statusMessage || "");
  const [status, setStatus] = useState(currentUser?.status || "online");
  const [avatar, setAvatar] = useState(currentUser?.avatar || "");
  const [selectedPresetId, setSelectedPresetId] = useState(null);

  const [customAvatarUrl, setCustomAvatarUrl] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [error, setError] = useState("");
  const swipeDown = useSwipeDownDismiss({ enabled: isOpen, onClose });

  useEffect(() => {
    if (!isOpen || !currentUser) return;
    setDisplayName(currentUser.displayName || "");
    setUsername(currentUser.username || "");
    setBio(currentUser.bio || "");
    setStatusMessage(currentUser.statusMessage || "");
    setStatus(currentUser.status || "online");
    setAvatar(currentUser.avatar || "");
    setError("");
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError("Image size must be less than 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result);
        setError("");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyUrl = () => {
    if (customAvatarUrl.trim()) {
      setAvatar(customAvatarUrl.trim());
      setCustomAvatarUrl("");
      setShowUrlInput(false);
      setError("");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!displayName.trim()) {
      setError("Display name cannot be empty.");
      return;
    }
    const cleanUsername = username.replace(/^@+/, "").trim();
    if (!cleanUsername || cleanUsername.length < 3) {
      setError("Username must be at least 3 characters long.");
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      setError("Username can only contain letters, numbers, and underscores.");
      return;
    }

    onSave({
      displayName: displayName.trim(),
      username: cleanUsername.toLowerCase(),
      bio: bio.trim(),
      statusMessage: statusMessage.trim(),
      status,
      avatar
    });

    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4 overflow-y-auto"
      style={{ opacity: swipeDown.opacity }}
      onClick={onClose}
      {...swipeDown.handlers}
    >
      <div
        className="bg-light-surface dark:bg-dark-surface rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-light-border dark:border-dark-border shadow-soft-lg space-y-6 animate-android-sheet my-8"
        style={swipeDown.sheetStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-light-border/80 dark:border-dark-border/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-light-main dark:text-dark-main">
                Edit Profile
              </h3>
              <p className="text-xs text-light-muted dark:text-dark-muted">
                Update your public profile details and avatar
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-light-muted hover:text-light-main dark:hover:text-dark-main hover:bg-light-bg dark:hover:bg-dark-sidebar transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Avatar Section */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted">
              Profile Picture
            </label>

            <div className="flex items-center gap-4">
              <Avatar
                src={avatar}
                alt={displayName}
                size={76}
                isOnline={status === "online"}
                showStatus={true}
                className="ring-4 ring-primary/20"
              />

              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-xs font-semibold text-light-main dark:text-dark-main hover:border-primary transition-colors">
                    <Upload className="w-3.5 h-3.5 text-primary" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowUrlInput(!showUrlInput)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-xs font-semibold text-light-main dark:text-dark-main hover:border-primary transition-colors"
                  >
                    <LinkIcon className="w-3.5 h-3.5 text-primary" />
                    <span>Image Link</span>
                  </button>
                </div>

                <p className="text-[11px] text-light-muted dark:text-dark-muted">
                  Choose from presets below or upload your own photo
                </p>
              </div>
            </div>

            {/* Custom URL Input Box */}
            {showUrlInput && (
              <div className="flex gap-2 pt-1 animate-in fade-in duration-150">
                <input
                  type="url"
                  value={customAvatarUrl}
                  onChange={(e) => setCustomAvatarUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="flex-1 py-2 px-3 rounded-xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-xs text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <button
                  type="button"
                  onClick={handleApplyUrl}
                  className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover"
                >
                  Apply
                </button>
              </div>
            )}

            {/* Preset Avatars Gallery */}
            <div>
              <p className="text-[11px] font-semibold text-light-muted dark:text-dark-muted mb-2">
                Preset Avatars:
              </p>
              <div className="flex flex-wrap gap-2.5">
                {PRESET_AVATARS.map((av) => {
                  const isSelected = selectedPresetId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={async () => {
                        setSelectedPresetId(av.id);
                        const dataUrl = await presetToDataUrl(av);
                        setAvatar(dataUrl);
                        setError("");
                      }}
                      className={`relative rounded-2xl overflow-hidden transition-transform hover:scale-110 ${
                        isSelected ? "ring-2 ring-primary scale-110" : "opacity-80 hover:opacity-100"
                      }`}
                      title={av.label}
                    >
                      <div
                        className="w-10 h-10"
                        style={{ background: av.bg }}
                        dangerouslySetInnerHTML={{ __html: av.svg }}
                      />
                      {isSelected && (
                        <span className="absolute inset-0 bg-primary/30 flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Display Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
              Full Name / Display Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (error) setError("");
                }}
                required
                placeholder="Alex Rivera"
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main focus:ring-2 focus:ring-primary/40 focus:outline-none"
              />
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
              Username Handle
            </label>
            <div className="relative">
              <span className="text-sm font-bold text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                @
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""));
                  if (error) setError("");
                }}
                required
                placeholder="alex_rivera"
                className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main focus:ring-2 focus:ring-primary/40 focus:outline-none"
              />
            </div>
          </div>

          {/* Status Selector & Status Message */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
                Online Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full py-2.5 px-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-xs font-semibold text-light-main dark:text-dark-main focus:ring-2 focus:ring-primary/40 focus:outline-none"
              >
                <option value="online">🟢 Online</option>
                <option value="away">🟡 Away</option>
                <option value="busy">🔴 Busy</option>
                <option value="offline">⚪ Invisible / Offline</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
                Status Message
              </label>
              <input
                type="text"
                value={statusMessage}
                onChange={(e) => setStatusMessage(e.target.value)}
                placeholder="Working on new designs 🎨"
                className="w-full py-2.5 px-4 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-xs text-light-main dark:text-dark-main focus:ring-2 focus:ring-primary/40 focus:outline-none"
              />
            </div>
          </div>

          {/* Bio */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted">
                Bio / About Me
              </label>
              <span className="text-[11px] text-light-muted dark:text-dark-muted">
                {bio.length}/160
              </span>
            </div>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 160))}
              rows={3}
              placeholder="Tell others a bit about yourself..."
              className="w-full py-2.5 px-4 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main focus:ring-2 focus:ring-primary/40 focus:outline-none resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-light-border/80 dark:border-dark-border/80">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-2xl text-xs font-semibold text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main hover:bg-light-bg dark:hover:bg-dark-sidebar transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all transform active:scale-95 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default EditProfileModal;
