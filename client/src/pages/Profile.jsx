// client/src/pages/Profile.jsx
import React, { useState } from "react";
import {
  Camera,
  Edit3,
  Mail,
  Calendar,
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

  const [isModalOpen, setIsModalOpen]         = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showQRModal, setShowQRModal]         = useState(false);
  const [toastMessage, setToastMessage]       = useState("");

  useBackClose(isModalOpen, () => setIsModalOpen(false));
  useBackClose(showDeleteModal, () => setShowDeleteModal(false));
  useBackClose(showQRModal, () => setShowQRModal(false));

  const handleSaveProfile = async (updatedData) => {
    const formData = new FormData();
    if (updatedData.displayName) formData.append("displayName", updatedData.displayName);
    if (updatedData.bio !== undefined) formData.append("bio", updatedData.bio);

    if (updatedData.avatar && updatedData.avatar.startsWith("data:")) {
      const blob = dataUrlToBlob(updatedData.avatar);
      formData.append("avatar", blob, "avatar.png");
    }

    const result = await updateProfileApi(formData);
    if (result?.success) {
      updateLocalProfile({
        displayName: updatedData.displayName,
        bio:         updatedData.bio,
        avatar:      result.user?.avatar || updatedData.avatar,
        status:      updatedData.status,
        statusMessage: updatedData.statusMessage,
      });
      setToastMessage("Profile updated");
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

  return (
    <div className="min-h-full bg-light-bg dark:bg-black text-light-main dark:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 px-4 py-3 rounded-xl bg-[#262626] text-white border border-[#363636] shadow-soft-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-3 duration-200">
          <Check className="w-4 h-4 text-[#1CD14F] stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Instagram Profile Top Bar */}
      <header
        className="sticky top-0 z-20 px-4 md:px-8 py-3 bg-light-surface/95 dark:bg-black/95 backdrop-blur-md border-b border-light-border dark:border-[#262626] flex items-center justify-between"
        style={{ paddingTop: "max(12px, env(safe-area-inset-top, 12px))" }}
      >
        <h1 className="text-lg font-bold tracking-tight truncate">
          @{currentUser.username}
        </h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => navigate("/dashboard/calls")}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors"
            title="Call History"
            aria-label="Call History"
          >
            <PhoneCall className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowQRModal(true)}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors"
            title="My QR Code"
            aria-label="My QR Code"
          >
            <QrCode className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate("/dashboard/settings")}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-[#1C1C1E] transition-colors"
            title="Settings"
            aria-label="Settings"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 space-y-6">
        {/* Classic Instagram Avatar + Stats Row */}
        <div className="flex items-center gap-6 sm:gap-10">
          <div className="relative flex-shrink-0 group">
            <Avatar
              src={currentUser.avatar}
              alt={currentUser.displayName}
              size={88}
              hasRing={true}
              className="cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#0095F6] border-2 border-light-surface dark:border-black text-white flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
              title="Change Photo"
              aria-label="Change Photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 grid grid-cols-3 text-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/dashboard/friends")}
              className="py-1 rounded-lg hover:bg-black/5 dark:hover:bg-[#121212] transition-colors"
            >
              <p className="text-lg font-bold">{friends.length}</p>
              <p className="text-xs text-light-muted dark:text-[#A8A8A8]">friends</p>
            </button>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="py-1 rounded-lg hover:bg-black/5 dark:hover:bg-[#121212] transition-colors"
            >
              <p className="text-lg font-bold">{conversations.length}</p>
              <p className="text-xs text-light-muted dark:text-[#A8A8A8]">chats</p>
            </button>
            <div className="py-1 flex flex-col items-center justify-center">
              <select
                value={currentUser.status || "online"}
                onChange={(e) => handleQuickStatusChange(e.target.value)}
                aria-label="Status"
                className="bg-transparent text-xs font-bold text-center focus:outline-none cursor-pointer text-[#1CD14F]"
              >
                <option value="online" className="text-black dark:text-white dark:bg-[#121212]">Online</option>
                <option value="away" className="text-black dark:text-white dark:bg-[#121212]">Away</option>
                <option value="busy" className="text-black dark:text-white dark:bg-[#121212]">Busy</option>
                <option value="offline" className="text-black dark:text-white dark:bg-[#121212]">Hidden</option>
              </select>
              <p className="text-xs text-light-muted dark:text-[#A8A8A8]">status</p>
            </div>
          </div>
        </div>

        {/* Name & Bio */}
        <div className="space-y-1">
          <h2 className="text-sm font-bold">{currentUser.displayName}</h2>
          {currentUser.statusMessage && (
            <p className="text-xs text-[#0095F6] font-medium">
              {currentUser.statusMessage}
            </p>
          )}
          <p className="text-sm text-light-main/90 dark:text-[#F5F5F5] leading-relaxed">
            {currentUser.bio || "Tap Edit profile to add a bio."}
          </p>
        </div>

        {/* Instagram Side-by-Side Profile Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="py-2 px-4 rounded-lg bg-light-received dark:bg-[#262626] hover:bg-neutral-200 dark:hover:bg-[#363636] text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit profile</span>
          </button>
          <button
            type="button"
            onClick={() => setShowQRModal(true)}
            className="py-2 px-4 rounded-lg bg-light-received dark:bg-[#262626] hover:bg-neutral-200 dark:hover:bg-[#363636] text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Share profile</span>
          </button>
        </div>

        {/* Account Info Details Card */}
        <div className="p-5 rounded-2xl bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626] space-y-3">
          <h3 className="text-sm font-bold">Account Details</h3>

          <div className="divide-y divide-light-border/60 dark:divide-[#262626] text-sm">
            <div className="py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-light-muted dark:text-[#A8A8A8] text-xs">
                <Mail className="w-4 h-4 text-[#0095F6]" />
                <span>Email</span>
              </div>
              <span className="font-medium text-xs truncate">
                {currentUser.email || "—"}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-light-muted dark:text-[#A8A8A8] text-xs">
                <Calendar className="w-4 h-4 text-[#0095F6]" />
                <span>Joined</span>
              </div>
              <span className="font-medium text-xs">
                {currentUser.joinedDate || "Recently"}
              </span>
            </div>

            <div className="pt-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold">Session</p>
                <p className="text-[11px] text-light-muted dark:text-[#A8A8A8]">
                  Signed in on this device
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/login", { replace: true });
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#FF3040] bg-rose-500/10 hover:bg-rose-500/20 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="p-5 rounded-2xl bg-light-surface dark:bg-[#121212] border border-rose-500/25 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm font-semibold text-[#FF3040]">Delete Account</p>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8] mt-0.5 max-w-xs">
              Permanently remove your account and all messages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#FF3040] border border-rose-500/30 hover:bg-rose-500/10 transition-colors flex-shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Account
          </button>
        </div>
      </div>

      {showQRModal && <QRCodeModal onClose={() => setShowQRModal(false)} />}

      {showDeleteModal && (
        <DeleteAccountModal
          onClose={() => setShowDeleteModal(false)}
          onDeleted={() => {
            logout();
            navigate("/login?deleted=true", { replace: true });
          }}
        />
      )}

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
