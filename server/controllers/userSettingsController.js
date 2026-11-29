// server/controllers/userSettingsController.js
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";

const EVERYWHERE_FRIENDS_NOBODY = ["everyone", "friends", "nobody"];
const EVERYONE_FRIENDS = ["everyone", "friends"];

// GET /api/users/privacy
export const getPrivacy = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select("privacy").lean();
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, privacy: user.privacy });
  } catch (err) { next(err); }
};

// PATCH /api/users/privacy
export const updatePrivacy = async (req, res, next) => {
  try {
    const updates = {};
    const allowed = {
      onlineStatus:   EVERYWHERE_FRIENDS_NOBODY,
      lastSeen:       EVERYWHERE_FRIENDS_NOBODY,
      profileVisible: EVERYWHERE_FRIENDS_NOBODY,
      whoCanMessage:  EVERYONE_FRIENDS,
      profilePicture: EVERYWHERE_FRIENDS_NOBODY,
      bio:            EVERYWHERE_FRIENDS_NOBODY
    };

    for (const [field, validValues] of Object.entries(allowed)) {
      const val = req.body[field];
      if (val !== undefined) {
        if (!validValues.includes(val)) {
          return res.status(400).json({ success: false, message: `Invalid value for ${field}` });
        }
        updates[`privacy.${field}`] = val;
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "No valid fields to update" });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true }
    ).select("privacy");

    res.json({ success: true, privacy: user.privacy });
  } catch (err) { next(err); }
};

// PATCH /api/users/password
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: "Both current and new password are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.userId).select("+password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const match = await user.comparePassword(currentPassword);
    if (!match) {
      return res.status(401).json({ success: false, message: "Current password is incorrect" });
    }

    user.password = newPassword; // pre-save hook hashes it
    await user.save();

    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) { next(err); }
};

// DELETE /api/users/me
export const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: "Password is required to delete your account" });
    }

    const user = await User.findById(req.userId).select("+password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const match = await user.comparePassword(password);
    if (!match) {
      return res.status(401).json({ success: false, message: "Incorrect password" });
    }

    await Promise.all([
      FriendRequest.deleteMany({ $or: [{ sender: req.userId }, { receiver: req.userId }] }),
      Message.deleteMany({ $or: [{ sender: req.userId }, { receiver: req.userId }] }),
      Conversation.deleteMany({ participants: req.userId }),
      Notification.deleteMany({ $or: [{ recipient: req.userId }, { sender: req.userId }] }),
      User.findByIdAndDelete(req.userId)
    ]);

    res.json({ success: true, message: "Account deleted successfully" });
  } catch (err) { next(err); }
};
