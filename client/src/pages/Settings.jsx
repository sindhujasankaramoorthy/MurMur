// client/src/pages/Settings.jsx
import React, { useState, useEffect, useCallback } from "react";
import {
  Palette, Moon, Sun, Bell, Lock, Shield,
  Check, LogOut, Sparkles, RotateCcw,
  AlertCircle, CheckCircle2, Loader2, Trash2, Volume2, VolumeX,
  Eye, EyeOff, Chrome, Smartphone
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { ChatCustomizerView } from "../components/ChatCustomizerModal";
import { usePushNotifications } from "../hooks/usePushNotifications";
import { haptic, isHapticsEnabled, setHapticsEnabled } from "../utils/haptics";
import api from "../api/client";

// ── Notification settings helpers (localStorage) ────────────────────────────
const NOTIF_KEY = "murmur-notif-settings";
const DEFAULT_NOTIF = {
  messagePreview: true,
  soundAlerts: true,
  // On by default; the browser permission prompt is still what actually allows them
  desktopNotifications: true,
  readReceipts: true,
};
export const getNotifSettings = () => {
  try {
    const s = localStorage.getItem(NOTIF_KEY);
    return s ? { ...DEFAULT_NOTIF, ...JSON.parse(s) } : DEFAULT_NOTIF;
  } catch { return DEFAULT_NOTIF; }
};
const saveNotifSettings = (s) => {
  try { localStorage.setItem(NOTIF_KEY, JSON.stringify(s)); } catch {}
};

// Web Audio API beep – used to preview the sound alert
const playBeep = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
  } catch {}
};

// ── Privacy Settings Tab ────────────────────────────────────────────────────
const PRIVACY_OPTIONS_3 = [
  { value: "everyone", label: "Everyone" },
  { value: "friends",  label: "Friends only" },
  { value: "nobody",   label: "Nobody" },
];
const PRIVACY_OPTIONS_2 = [
  { value: "everyone", label: "Everyone" },
  { value: "friends",  label: "Friends only" },
];

const PrivacySelect = ({ label, description, value, onChange, options }) => (
  <div className="flex items-center justify-between gap-4 py-4 border-b border-light-border/60 dark:border-dark-border/60 last:border-0">
    <div>
      <h4 className="text-sm font-semibold text-light-main dark:text-dark-main">{label}</h4>
      <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">{description}</p>
    </div>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="py-1.5 px-3 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-xs font-semibold text-light-main dark:text-dark-main focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  </div>
);

const PrivacyTab = () => {
  const [privacy, setPrivacy] = useState({
    onlineStatus:   "everyone",
    lastSeen:       "everyone",
    profileVisible: "everyone",
    whoCanMessage:  "friends",
    profilePicture: "everyone",
    bio:            "everyone",
  });
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [status,  setStatus]  = useState(null);

  useEffect(() => {
    api.get("/users/privacy")
      .then((res) => { if (res.success) setPrivacy(res.privacy); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (field, val) => setPrivacy((p) => ({ ...p, [field]: val }));

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await api.patch("/users/privacy", privacy);
      if (res.success) { setPrivacy(res.privacy); setStatus("saved"); }
      else setStatus("error");
    } catch { setStatus("error"); }
    finally { setSaving(false); setTimeout(() => setStatus(null), 3000); }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="w-6 h-6 animate-spin text-primary" />
    </div>
  );

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-4">
      <div>
        <h3 className="text-lg font-bold text-light-main dark:text-dark-main">Privacy Settings</h3>
        <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">
          Control who can see your information and interact with you.
        </p>
      </div>

      <div>
        <PrivacySelect label="Online Status"       description="Who can see when you're active"           value={privacy.onlineStatus}   onChange={(v) => handleChange("onlineStatus", v)}   options={PRIVACY_OPTIONS_3} />
        <PrivacySelect label="Last Seen"           description="Who can see when you were last online"    value={privacy.lastSeen}       onChange={(v) => handleChange("lastSeen", v)}       options={PRIVACY_OPTIONS_3} />
        <PrivacySelect label="Profile Visibility"  description="Who can view your profile page"           value={privacy.profileVisible} onChange={(v) => handleChange("profileVisible", v)} options={PRIVACY_OPTIONS_3} />
        <PrivacySelect label="Who Can Message You" description="Restrict who can start conversations"     value={privacy.whoCanMessage}  onChange={(v) => handleChange("whoCanMessage", v)}  options={PRIVACY_OPTIONS_2} />
        <PrivacySelect label="Profile Picture"     description="Who can see your profile photo"           value={privacy.profilePicture} onChange={(v) => handleChange("profilePicture", v)} options={PRIVACY_OPTIONS_3} />
        <PrivacySelect label="Bio"                 description="Who can see your bio text"                value={privacy.bio}            onChange={(v) => handleChange("bio", v)}            options={PRIVACY_OPTIONS_3} />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-colors disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
          Save Privacy Settings
        </button>
        {status === "saved" && (
          <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
            <CheckCircle2 className="w-4 h-4" /> Saved
          </span>
        )}
        {status === "error" && (
          <span className="flex items-center gap-1.5 text-xs text-rose-500 font-semibold">
            <AlertCircle className="w-4 h-4" /> Failed to save
          </span>
        )}
      </div>
    </div>
  );
};

// ── Account Tab ─────────────────────────────────────────────────────────────
const AccountTab = ({ logout, navigate, authUser }) => {
  const isGoogle = authUser?.authMethod === "google";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent,     setShowCurrent]     = useState(false);
  const [showNew,         setShowNew]         = useState(false);
  const [pwdStatus,  setPwdStatus]  = useState(null);
  const [pwdLoading, setPwdLoading] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirm,  setDeleteConfirm]  = useState(false);
  const [deleteStatus,   setDeleteStatus]   = useState(null);
  const [deleteLoading,  setDeleteLoading]  = useState(false);

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword) {
      setPwdStatus("Fill in both fields."); return;
    }
    if (newPassword.length < 6) {
      setPwdStatus("New password must be at least 6 characters."); return;
    }
    if (newPassword !== confirmPassword) {
      setPwdStatus("New passwords do not match."); return;
    }
    setPwdLoading(true);
    setPwdStatus(null);
    try {
      const res = await api.patch("/users/password", { currentPassword, newPassword });
      if (res.success) {
        setPwdStatus("saved");
        setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      } else {
        setPwdStatus(res.message || "Failed to update password.");
      }
    } catch (err) {
      setPwdStatus(err.message || "Failed to update password.");
    } finally {
      setPwdLoading(false);
      setTimeout(() => setPwdStatus(null), 4000);
    }
  };

  const handleDeleteAccount = async () => {
    if (!isGoogle && !deletePassword) { setDeleteStatus("Enter your password."); return; }
    setDeleteLoading(true);
    setDeleteStatus(null);
    try {
      const body = isGoogle ? {} : { password: deletePassword };
      const res = await api.delete("/users/me", body);
      if (res.success) {
        logout();
        navigate("/login", { replace: true });
      } else {
        setDeleteStatus(res.message || "Failed to delete account.");
      }
    } catch (err) {
      setDeleteStatus(err.message || "Failed to delete account.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const PasswordInput = ({ label, value, onChange, show, toggleShow, placeholder }) => (
    <div>
      <label className="block text-xs font-bold uppercase text-light-muted dark:text-dark-muted mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full py-2.5 px-4 pr-10 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main focus:ring-2 focus:ring-primary/40 focus:outline-none"
        />
        <button type="button" onClick={toggleShow} className="absolute right-3 top-1/2 -translate-y-1/2 text-light-muted hover:text-light-main dark:hover:text-dark-main">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-8">
      <div>
        <h3 className="text-lg font-bold text-light-main dark:text-dark-main">Account & Security</h3>
        <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">
          Manage your credentials, sessions, and account data.
        </p>
      </div>

      {/* Change Password */}
      {isGoogle ? (
        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 flex items-start gap-3">
          <Chrome className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-light-main dark:text-dark-main">Signed in with Google</p>
            <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">
              Password management is handled by your Google account. Visit myaccount.google.com to change it.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4 max-w-md">
          <h4 className="text-sm font-bold text-light-main dark:text-dark-main">Change Password</h4>
          <PasswordInput
            label="Current Password"
            value={currentPassword}
            onChange={setCurrentPassword}
            show={showCurrent}
            toggleShow={() => setShowCurrent((v) => !v)}
            placeholder="••••••••••••"
          />
          <PasswordInput
            label="New Password"
            value={newPassword}
            onChange={setNewPassword}
            show={showNew}
            toggleShow={() => setShowNew((v) => !v)}
            placeholder="Minimum 6 characters"
          />
          <div>
            <label className="block text-xs font-bold uppercase text-light-muted dark:text-dark-muted mb-1.5">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full py-2.5 px-4 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main focus:ring-2 focus:ring-primary/40 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handlePasswordChange}
              disabled={pwdLoading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-colors disabled:opacity-60"
            >
              {pwdLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              Update Password
            </button>
            {pwdStatus === "saved" && (
              <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Password updated
              </span>
            )}
            {pwdStatus && pwdStatus !== "saved" && (
              <span className="flex items-center gap-1.5 text-xs text-rose-500 font-semibold">
                <AlertCircle className="w-4 h-4" /> {pwdStatus}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Sign Out */}
      <div className="pt-6 border-t border-light-border/60 dark:border-dark-border/60 flex items-center justify-between max-w-md">
        <div>
          <h4 className="text-sm font-semibold text-rose-500">Sign Out</h4>
          <p className="text-xs text-light-muted dark:text-dark-muted">
            Log out of your current session on this device
          </p>
        </div>
        <button
          type="button"
          onClick={() => { logout(); navigate("/login", { replace: true }); }}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow-soft transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>

      {/* Delete Account */}
      <div className="pt-6 border-t border-light-border/60 dark:border-dark-border/60 space-y-4 max-w-md">
        <div>
          <h4 className="text-sm font-bold text-rose-600">Delete Account</h4>
          <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">
            Permanently delete your account and all data. This cannot be undone.
          </p>
        </div>

        {!deleteConfirm ? (
          <button
            type="button"
            onClick={() => setDeleteConfirm(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Delete My Account
          </button>
        ) : (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 space-y-3">
            <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
              {isGoogle
                ? "Are you sure? This will permanently delete your account and all data."
                : "Enter your password to confirm account deletion:"}
            </p>
            {!isGoogle && (
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Your current password"
                className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-dark-bg border border-rose-200 dark:border-rose-800 text-sm text-light-main dark:text-dark-main focus:ring-2 focus:ring-rose-400/40 focus:outline-none"
              />
            )}
            {deleteStatus && (
              <p className="text-xs text-rose-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> {deleteStatus}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors disabled:opacity-60"
              >
                {deleteLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                Confirm Delete
              </button>
              <button
                onClick={() => { setDeleteConfirm(false); setDeletePassword(""); setDeleteStatus(null); }}
                className="px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Notifications Tab ───────────────────────────────────────────────────────
const NotificationsTab = () => {
  const [settings, setSettings] = useState(getNotifSettings);
  const [hapticsOn, setHapticsOn] = useState(isHapticsEnabled);
  const { permission, subscribe } = usePushNotifications();

  const toggleHaptics = useCallback(() => {
    setHapticsOn((prev) => {
      const next = !prev;
      setHapticsEnabled(next);
      if (next) haptic.success();
      return next;
    });
  }, []);

  const toggle = useCallback(async (key) => {
    if (key === "desktopNotifications") {
      if (!settings.desktopNotifications) {
        // Turning ON — request permission
        const granted = await subscribe();
        if (!granted) return; // permission denied, don't flip the toggle
      }
      setSettings((prev) => {
        const next = { ...prev, desktopNotifications: !prev.desktopNotifications };
        saveNotifSettings(next);
        return next;
      });
      return;
    }

    if (key === "soundAlerts") {
      setSettings((prev) => {
        const next = { ...prev, soundAlerts: !prev.soundAlerts };
        saveNotifSettings(next);
        if (next.soundAlerts) playBeep(); // preview the sound when turning on
        return next;
      });
      return;
    }

    setSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      saveNotifSettings(next);
      return next;
    });
  }, [settings, subscribe]);

  const items = [
    {
      id: "messagePreview",
      title: "Message Previews",
      desc: "Show text content in notifications instead of just 'New message'",
      icon: <Eye className="w-4 h-4" />,
    },
    {
      id: "soundAlerts",
      title: "In-App Sounds",
      desc: "Play a chime when new messages arrive",
      icon: settings.soundAlerts ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />,
    },
    {
      id: "desktopNotifications",
      title: "Desktop Push Alerts",
      desc: permission === "denied"
        ? "Blocked in browser — allow in site settings to enable"
        : "Receive OS notifications when the app is in the background",
      icon: <Bell className="w-4 h-4" />,
      disabled: permission === "denied",
    },
      {
      id: "readReceipts",
      title: "Read Receipts",
      desc: "Let friends see when you've read their messages (blue ticks)",
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    {
      id: "hapticFeedback",
      title: "Haptic Feedback",
      desc: "Subtle vibrations on gestures, reactions, tab switches, and sent messages",
      icon: <Smartphone className="w-4 h-4" />,
      isCustom: true,
      value: hapticsOn,
      onToggle: toggleHaptics,
    },
  ];

  return (
    <div className="p-6 md:p-8 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-6">
      <div>
        <h3 className="text-lg font-bold text-light-main dark:text-dark-main">Notification Preferences</h3>
        <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">
          Changes save instantly and persist across reloads.
        </p>
      </div>

      <div className="divide-y divide-light-border/60 dark:divide-dark-border/60">
        {items.map((item) => {
          const isOn = item.isCustom ? item.value : settings[item.id];
          return (
          <div key={item.id} className="py-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex-shrink-0 ${isOn ? "text-primary" : "text-light-muted dark:text-dark-muted"}`}>
                {item.icon}
              </span>
              <div>
                <h4 className="text-sm font-semibold text-light-main dark:text-dark-main">{item.title}</h4>
                <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">{item.desc}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={item.disabled}
              onClick={() => !item.disabled && (item.isCustom ? item.onToggle() : toggle(item.id))}
              className={`w-12 h-6 rounded-full transition-colors relative flex items-center px-0.5 flex-shrink-0 ${
                item.disabled
                  ? "opacity-40 cursor-not-allowed bg-slate-300 dark:bg-slate-700"
                  : isOn
                    ? "bg-primary"
                    : "bg-slate-300 dark:bg-slate-700"
              }`}
            >
              <span className={`w-5 h-5 rounded-full bg-white shadow-soft transition-transform ${isOn ? "translate-x-6" : "translate-x-0"}`} />
            </button>
          </div>
          );
        })}
      </div>

      {permission === "granted" && settings.desktopNotifications && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            Push notifications are enabled — you'll be notified even when MurMur is in the background.
          </p>
        </div>
      )}
    </div>
  );
};

// ── Main Settings Component ─────────────────────────────────────────────────
const Settings = () => {
  const { isDark, toggleTheme, activeTheme, selectPresetTheme, resetToDefaultTheme, presetThemes } = useTheme();
  const { logout, authUser } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("chat");

  const tabs = [
    { id: "chat",          label: "Chat",          icon: Palette },
    { id: "appearance",    label: "Appearance",    icon: isDark ? Moon : Sun },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "privacy",       label: "Privacy",       icon: Shield },
    { id: "account",       label: "Account",       icon: Lock },
  ];

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-light-main dark:text-dark-main">Settings</h1>
        <p className="text-xs md:text-sm text-light-muted dark:text-dark-muted mt-1">
          Customize your MurMur messaging experience, themes and preferences
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 border-b border-light-border dark:border-dark-border text-xs font-semibold">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => { haptic.light(); setActiveTab(tab.id); }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl whitespace-nowrap transition-all tap-scale ${
                isActive
                  ? "bg-primary text-white shadow-soft font-bold"
                  : "text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main hover:bg-light-surface dark:hover:bg-dark-surface"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "chat" && (
        <div className="p-6 md:p-8 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft">
          <div className="mb-4">
            <h3 className="text-lg font-bold text-light-main dark:text-dark-main">Chat Theme & Wallpapers</h3>
            <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">Select custom bubble colors and wallpaper patterns.</p>
          </div>
          <ChatCustomizerView />
        </div>
      )}

      {activeTab === "appearance" && (
        <div className="p-6 md:p-8 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-6">
          <div>
            <h3 className="text-lg font-bold text-light-main dark:text-dark-main">Application Theme</h3>
            <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">Choose your preferred interface appearance.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div onClick={() => { if (isDark) toggleTheme(); }}
              className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${!isDark ? "border-primary bg-primary/5 shadow-soft" : "border-light-border dark:border-dark-border hover:border-primary/50"}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center"><Sun className="w-5 h-5" /></div>
                {!isDark && <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center"><Check className="w-3.5 h-3.5 stroke-[3]" /></span>}
              </div>
              <h4 className="font-bold text-sm text-light-main dark:text-dark-main">Light Mode</h4>
              <p className="text-xs text-light-muted dark:text-dark-muted mt-1">Soft slate palette with clean white surfaces.</p>
            </div>
            <div onClick={() => { if (!isDark) toggleTheme(); }}
              className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${isDark ? "border-primary bg-primary/10 shadow-soft" : "border-light-border dark:border-dark-border hover:border-primary/50"}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-950 text-indigo-400 flex items-center justify-center"><Moon className="w-5 h-5" /></div>
                {isDark && <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center"><Check className="w-3.5 h-3.5 stroke-[3]" /></span>}
              </div>
              <h4 className="font-bold text-sm text-light-main dark:text-dark-main">Dark Mode</h4>
              <p className="text-xs text-light-muted dark:text-dark-muted mt-1">Deep midnight slate that reduces eye fatigue.</p>
            </div>
          </div>
          <div className="pt-6 border-t border-light-border/60 dark:border-dark-border/60 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-bold text-light-main dark:text-dark-main flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> Application Color Palette
                </h4>
                <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">Updates buttons, sidebar, accents, and bubbles.</p>
              </div>
              <button onClick={resetToDefaultTheme} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-light-border dark:border-dark-border text-xs font-semibold text-light-muted hover:text-primary transition-colors self-start sm:self-auto">
                <RotateCcw className="w-3 h-3" /> Reset to Default
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {presetThemes.map((preset) => {
                const isSelected = activeTheme.id === preset.id;
                return (
                  <div key={preset.id} onClick={() => selectPresetTheme(preset.id)}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3 relative ${isSelected ? "border-primary bg-primary/5 shadow-soft" : "border-light-border dark:border-dark-border hover:border-primary/50"}`}>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-soft flex-shrink-0" style={{ backgroundColor: preset.primary }}>
                      {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-light-main dark:text-dark-main truncate">{preset.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <p className="text-[10px] text-light-muted dark:text-dark-muted font-mono truncate">{preset.primary}</p>
                        {preset.badge && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-primary/10 text-primary">{preset.badge}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === "notifications" && <NotificationsTab />}
      {activeTab === "privacy"       && <PrivacyTab />}
      {activeTab === "account"       && <AccountTab logout={logout} navigate={navigate} authUser={authUser} />}
    </div>
  );
};

export default Settings;
