// client/src/pages/Profile.jsx
import React, { useState } from "react";
import {
  Camera,
  Edit3,
  Mail,
  Calendar,
  Sparkles,
  Check,
  LogOut,
  Trash2,
  QrCode,
  Settings as SettingsIcon,
  PhoneCall
} from "lucide-react";
import Avatar from "../components/Avatar";
import EditProfileModal from "../components/EditProfileModal";
import DeleteAccountModal from "../components/DeleteAccountModal";
import QRCodeModal from "../components/QRCodeModal";
import { useChat } from "../context/ChatContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useBackClose } from "../hooks/useBackClose";

// Convert a data-URL to a Blob for FormData upload
const dataUrlToBlob = (dataUrl) => {
  const [header, b64] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)[1];
  const bytes = atob(b64);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new Blob([arr], { type: mime });
};

const Profile = () => {
  const { currentUser, updateProfile: updateLocalProfile, friends, conversations } = useChat();
  const { logout, updateProfile: updateProfileApi } = useAuth();
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen]           = useState(false);
  const [showDeleteModal, setShowDeleteModal]   = useState(false);
  const [showQRModal, setShowQRModal]           = useState(false);
  const [toastMessage, setToastMessage]         = useState("");

  useBackClose(isModalOpen, () => setIsModalOpen(false));
  useBackClose(showQRModal, () => setShowQRModal(false));
  useBackClose(showDeleteModal, () => setShowDeleteModal(false));

  const handleSaveProfile = async (updatedData) => {
    const formData = new FormData();
    if (updatedData.displayName) formData.append("displayName", updatedData.displayName);
    if (updatedData.bio !== undefined) formData.append("bio", updatedData.bio);

    // avatar: data-URL → Blob file upload
    if (updatedData.avatar && updatedData.avatar.startsWith("data:")) {
      const blob = dataUrlToBlob(updatedData.avatar);
      formData.append("avatar", blob, "avatar.png");
    }

    const result = await updateProfileApi(formData);
    if (result?.success) {
      // Sync the local chat context user so the UI reflects changes immediately
      updateLocalProfile({
        displayName: updatedData.displayName,
        bio:         updatedData.bio,
        avatar:      result.user?.avatar || updatedData.avatar,
        status:      updatedData.status,
        statusMessage: updatedData.statusMessage,
      });
      setToastMessage("Profile updated successfully! ✨");
    } else {
      setToastMessage("Could not save profile. Please try again.");
    }
    setTimeout(() => setToastMessage(""), 3000);
  };

  const handleQuickStatusChange = (newStatus) => {
    updateLocalProfile({ status: newStatus });
    setToastMessage(`Status changed to ${newStatus}`);
    setTimeout(() => setToastMessage(""), 2000);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "online":
        return "bg-emerald-500";
      case "away":
        return "bg-amber-400";
      case "busy":
        return "bg-rose-500";
      default:
        return "bg-slate-400";
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 p-4 rounded-2xl bg-primary text-white shadow-soft-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-3 duration-200">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Profile Header Banner & Avatar Card */}
      <div className="rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft overflow-hidden">
        {/* Decorative Cover */}
        <div className="h-40 md:h-52 bg-gradient-to-r from-primary via-primary-hover to-secondary relative p-3.5 sm:p-4 flex justify-between items-start gap-2">
          <div className="px-2.5 sm:px-3 py-1.5 rounded-full bg-black/20 backdrop-blur-sm text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap flex-shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
            <span><span className="hidden sm:inline">MurMur </span>Profile</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => navigate("/dashboard/calls")}
              aria-label="Call History"
              title="Call History"
              className="md:hidden p-2 rounded-full bg-black/30 backdrop-blur-sm text-white border border-white/20 hover:bg-black/45 active:scale-95 transition-all"
            >
              <PhoneCall className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/dashboard/settings")}
              aria-label="Settings"
              title="Settings"
              className="md:hidden p-2 rounded-full bg-black/30 backdrop-blur-sm text-white border border-white/20 hover:bg-black/45 active:scale-95 transition-all"
            >
              <SettingsIcon className="w-3.5 h-3.5" />
            </button>
            {/* Quick Online Status Dropdown Pill */}
            <select
              value={currentUser.status || "online"}
              onChange={(e) => handleQuickStatusChange(e.target.value)}
              className="bg-black/30 backdrop-blur-sm text-white text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-full border border-white/20 focus:outline-none cursor-pointer"
            >
              <option value="online" className="text-black">🟢 Online</option>
              <option value="away" className="text-black">🟡 Away</option>
              <option value="busy" className="text-black">🔴 Busy</option>
              <option value="offline" className="text-black">⚪ Invisible</option>
            </select>
          </div>
        </div>

        {/* Profile Details Container */}
        <div className="px-6 pb-6 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-16 sm:-mt-20 gap-4 mb-4">
            {/* Avatar with Camera Trigger */}
            <div className="relative inline-block group">
              <Avatar
                src={currentUser.avatar}
                alt={currentUser.displayName}
                size={110}
                isOnline={currentUser.status === "online"}
                showStatus={true}
                className="ring-4 ring-light-surface dark:ring-dark-surface shadow-soft cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="absolute bottom-1 right-1 p-2 rounded-full bg-primary text-white shadow-soft hover:bg-primary-hover transition-transform transform active:scale-95 group-hover:scale-110"
                title="Change Photo"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => setShowQRModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-light-bg dark:bg-dark-sidebar hover:bg-primary/10 dark:hover:bg-primary/20 border border-light-border dark:border-dark-border text-xs font-bold text-primary shadow-soft transition-all transform active:scale-95"
              >
                <QrCode className="w-4 h-4" />
                <span>My QR Code</span>
              </button>
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all transform active:scale-95"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>

          {/* User Names & Status Message */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold text-light-main dark:text-dark-main">
                {currentUser.displayName}
              </h2>
              <span
                className={`w-3 h-3 rounded-full ${getStatusColor(currentUser.status)}`}
                title={`Status: ${currentUser.status || "online"}`}
              />
            </div>

            <p className="text-sm font-medium text-light-muted dark:text-dark-muted">
              @{currentUser.username}
            </p>

            <p className="text-xs text-primary font-semibold pt-1">
              "{currentUser.statusMessage || "Available to chat ✨"}"
            </p>
          </div>

          {/* Bio */}
          <p className="text-sm text-light-main/90 dark:text-dark-main/90 mt-3 leading-relaxed max-w-2xl">
            {currentUser.bio || "No bio yet. Tap 'Edit Profile' to add something about yourself!"}
          </p>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3 mt-6 pt-6 border-t border-light-border/60 dark:border-dark-border/60 text-center">
            <div className="p-3.5 rounded-2xl bg-light-bg/70 dark:bg-dark-sidebar/60 border border-light-border/40 dark:border-dark-border/40">
              <p className="text-lg font-extrabold text-primary">
                {friends.length}
              </p>
              <p className="text-xs text-light-muted dark:text-dark-muted font-medium">Friends</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-light-bg/70 dark:bg-dark-sidebar/60 border border-light-border/40 dark:border-dark-border/40">
              <p className="text-lg font-extrabold text-primary">
                {conversations.length}
              </p>
              <p className="text-xs text-light-muted dark:text-dark-muted font-medium">Active Chats</p>
            </div>
          </div>
        </div>
      </div>

      {/* Account Info Details Card */}
      <div className="p-6 rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft space-y-4">
        <h3 className="text-base font-bold text-light-main dark:text-dark-main">
          Account Information
        </h3>

        <div className="divide-y divide-light-border/60 dark:divide-dark-border/60 text-sm">
          <div className="py-3 flex items-center justify-between">
            <div className="flex items-center gap-3 text-light-muted dark:text-dark-muted">
              <Mail className="w-4 h-4 text-primary" />
              <span>Email Address</span>
            </div>
            <span className="font-semibold text-light-main dark:text-dark-main">
              {currentUser.email || "—"}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between">
            <div className="flex items-center gap-3 text-light-muted dark:text-dark-muted">
              <Calendar className="w-4 h-4 text-primary" />
              <span>Member Since</span>
            </div>
            <span className="font-semibold text-light-main dark:text-dark-main">
              {currentUser.joinedDate || "Recently"}
            </span>
          </div>

          {/* Session Management & Logout */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-light-main dark:text-dark-main">
                Active Session
              </p>
              <p className="text-[11px] text-light-muted dark:text-dark-muted">
                Persistent login on this browser
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/login", { replace: true });
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="p-6 rounded-3xl bg-light-surface dark:bg-dark-surface border border-rose-200 dark:border-rose-900/40 shadow-soft space-y-4">
        <div className="flex items-center gap-2">
          <Trash2 className="w-4 h-4 text-rose-500" />
          <h3 className="text-base font-bold text-rose-500">Danger Zone</h3>
        </div>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm font-semibold text-light-main dark:text-dark-main">Delete Account</p>
            <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5 max-w-xs">
              Permanently delete your account, all your data and uploaded media. This cannot be undone.
            </p>
          </div>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 transition-colors flex-shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Account
          </button>
        </div>
      </div>

      {/* QR Code Modal */}
      {showQRModal && <QRCodeModal onClose={() => setShowQRModal(false)} />}

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <DeleteAccountModal
          onClose={() => setShowDeleteModal(false)}
          onDeleted={() => {
            logout();
            navigate("/login?deleted=true", { replace: true });
          }}
        />
      )}

      {/* Edit Profile Modal Component */}
      <EditProfileModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentUser={currentUser}
        onSave={handleSaveProfile}
      />
    </div>
  );
};

export default Profile;
