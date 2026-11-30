// client/src/pages/ProfileSetup.jsx
import React, { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText, Calendar, ArrowRight,
  Loader2, AlertCircle, CheckCircle2, Sparkles,
  ImagePlus, X, User
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { PRESET_AVATARS, presetToBlob } from "../data/avatars";

const MAX_BIO = 160;

// ── Avatar Picker Modal ───────────────────────────────────────────────────────

const AvatarPickerModal = ({ onSelect, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
    <div
      className="relative w-full max-w-sm bg-light-surface dark:bg-dark-surface rounded-3xl p-6 shadow-soft-lg border border-light-border dark:border-dark-border"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-extrabold text-light-main dark:text-dark-main">Choose your avatar</h3>
        <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-light-bg dark:hover:bg-dark-bg text-light-muted dark:text-dark-muted transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-4 gap-3 mb-4">
        {PRESET_AVATARS.map((av) => (
          <button
            key={av.id}
            onClick={() => onSelect(av)}
            className="flex flex-col items-center gap-1 group"
          >
            <div
              className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-transparent group-hover:border-primary group-hover:scale-110 transition-all shadow-soft"
              style={{ background: av.bg }}
              dangerouslySetInnerHTML={{ __html: av.svg }}
            />
            <span className="text-[10px] text-light-muted dark:text-dark-muted group-hover:text-primary transition-colors font-medium">{av.label}</span>
          </button>
        ))}
      </div>
      <div className="border-t border-light-border dark:border-dark-border pt-4">
        <p className="text-xs text-center text-light-muted dark:text-dark-muted">or upload from your gallery</p>
      </div>
    </div>
  </div>
);

// ── Main Component ────────────────────────────────────────────────────────────

const ProfileSetup = () => {
  const { authUser, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(authUser?.displayName || "");
  const [bio, setBio]                 = useState(authUser?.bio || "");
  const [birthdate, setBirthdate]     = useState("");
  const [avatarFile, setAvatarFile]   = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(authUser?.avatar || "");
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [showPicker, setShowPicker]   = useState(false);

  const [isSaving, setIsSaving]     = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);
  const [error, setError]           = useState("");
  const [saved, setSaved]           = useState(false);

  const fileInputRef = useRef(null);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError("Image must be under 5 MB."); return; }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setSelectedAvatar(null);
    setError("");
    setShowPicker(false);
  };

  const handlePresetSelect = useCallback((av) => {
    setSelectedAvatar(av);
    setAvatarPreview(null);
    setAvatarFile(null);
    setShowPicker(false);
  }, []);

  const handleSave = async (skip = false) => {
    if (skip) { setIsSkipping(true); navigate("/onboarding"); return; }
    if (!displayName.trim()) { setError("Display name cannot be empty."); return; }

    setIsSaving(true);
    setError("");

    const formData = new FormData();
    formData.append("displayName", displayName.trim());
    formData.append("bio", bio.trim());
    if (birthdate) formData.append("birthdate", birthdate);

    if (avatarFile) {
      formData.append("avatar", avatarFile);
    } else if (selectedAvatar) {
      const blob = await presetToBlob(selectedAvatar);
      formData.append("avatar", blob, `avatar-${selectedAvatar.id}.png`);
    }

    const result = await updateProfile(formData);
    setIsSaving(false);

    if (result.success) {
      setSaved(true);
      setTimeout(() => navigate("/onboarding"), 800);
    } else {
      setError(result.error || "Could not save profile. Please try again.");
    }
  };

  const maxBirthdate = (() => {
    const d = new Date(); d.setFullYear(d.getFullYear() - 8);
    return d.toISOString().split("T")[0];
  })();

  const hasAvatar = avatarPreview || selectedAvatar;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-light-bg dark:bg-dark-bg text-light-main dark:text-dark-main transition-colors duration-300">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/10 dark:bg-primary/20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-secondary/30 dark:bg-secondary/15 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-light-surface dark:bg-dark-surface rounded-3xl p-8 sm:p-10 border border-light-border dark:border-dark-border shadow-soft-lg relative z-10 space-y-7">

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-1">
            <Sparkles className="w-3 h-3" /> New account
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-light-main dark:text-dark-main">Set up your profile</h1>
          <p className="text-xs text-light-muted dark:text-dark-muted">Help others recognise you. You can change this later.</p>
        </div>

        {/* Avatar picker */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => setShowPicker(true)}
            className="relative group focus:outline-none"
          >
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-light-border dark:border-dark-border shadow-soft group-hover:border-primary transition-colors">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
              ) : selectedAvatar ? (
                <div className="w-full h-full" style={{ background: selectedAvatar.bg }} dangerouslySetInnerHTML={{ __html: selectedAvatar.svg }} />
              ) : (
                <div className="w-full h-full bg-light-bg dark:bg-dark-bg flex items-center justify-center">
                  <User className="w-10 h-10 text-light-muted dark:text-dark-muted" />
                </div>
              )}
            </div>
            <div className="absolute inset-0 rounded-full bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <ImagePlus className="w-6 h-6 text-white" />
            </div>
            <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary border-2 border-light-surface dark:border-dark-surface flex items-center justify-center shadow-soft">
              <ImagePlus className="w-4 h-4 text-white" />
            </div>
          </button>

          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setShowPicker(true)} className="text-xs font-semibold text-primary hover:underline">
              {hasAvatar ? "Change avatar" : "Choose avatar"}
            </button>
            <span className="text-light-muted dark:text-dark-muted text-xs">·</span>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="text-xs font-semibold text-light-muted dark:text-dark-muted hover:text-primary hover:underline transition-colors">
              Upload photo
            </button>
          </div>
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
        </div>

        {/* Error / Success */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /><span>{error}</span>
          </div>
        )}
        {saved && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" /><span>Profile saved! Taking you to MurMur…</span>
          </div>
        )}

        {/* Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">Display Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type="text" value={displayName} onChange={(e) => { setDisplayName(e.target.value); setError(""); }} placeholder="How should people know you?" maxLength={50}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all" />
            </div>
          </div>
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted">Bio</label>
              <span className={`text-[11px] font-medium ${bio.length >= MAX_BIO ? "text-rose-400" : "text-light-muted dark:text-dark-muted"}`}>{bio.length}/{MAX_BIO}</span>
            </div>
            <div className="relative">
              <FileText className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-3.5 pointer-events-none" />
              <textarea value={bio} onChange={(e) => { setBio(e.target.value.slice(0, MAX_BIO)); setError(""); }} placeholder="A short bio about yourself…" rows={3}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">Birthday <span className="normal-case font-normal">(optional)</span></label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type="date" value={birthdate} onChange={(e) => { setBirthdate(e.target.value); setError(""); }} max={maxBirthdate}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all" />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3 pt-1">
          <button onClick={() => handleSave(false)} disabled={isSaving || saved}
            className="w-full py-3.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-soft transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><span>Complete Profile</span><ArrowRight className="w-4 h-4" /></>}
          </button>
          <button onClick={() => handleSave(true)} disabled={isSaving || isSkipping || saved}
            className="w-full py-2.5 rounded-2xl text-sm font-semibold text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main hover:bg-light-bg dark:hover:bg-dark-bg transition-colors disabled:opacity-40">
            Skip for now
          </button>
        </div>
      </div>

      {showPicker && (
        <AvatarPickerModal
          onSelect={handlePresetSelect}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
};

export default ProfileSetup;
