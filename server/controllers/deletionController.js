// server/controllers/deletionController.js
import { randomInt }  from "crypto";
import bcrypt         from "bcryptjs";
import { v2 as cloudinary } from "cloudinary";
import User              from "../models/User.js";
import DeletionOTP       from "../models/DeletionOTP.js";
import Message           from "../models/Message.js";
import Conversation      from "../models/Conversation.js";
import FriendRequest     from "../models/FriendRequest.js";
import Notification      from "../models/Notification.js";
import Call              from "../models/Call.js";
import PendingRegistration from "../models/PendingRegistration.js";
import { sendOTPEmail }  from "../utils/email.js";
import { getIO }         from "../socket/index.js";

const OTP_TTL_MS    = 5 * 60 * 1000;
const MAX_ATTEMPTS  = 5;
const MAX_RESENDS   = 3;
const RESEND_WAIT_S = 60;

const generateOTP = () => String(randomInt(100000, 999999));

// Extract Cloudinary public_id from a secure_url
const extractPublicId = (url) => {
  if (!url || !url.includes("cloudinary.com")) return null;
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^.]+)?$/);
  return match ? match[1] : null;
};

const configCloudinary = () =>
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key:    process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure:     true
  });

// ── POST /api/deletion/request-otp ───────────────────────────────────────────
export const requestDeletionOTP = async (req, res, next) => {
  try {
    // Always look up user from DB — never trust client-supplied email
    const user = await User.findById(req.userId).select("email displayName");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    // Check existing OTP for rate limiting
    const existing = await DeletionOTP.findOne({ userId: req.userId });
    if (existing) {
      if (existing.resendCount >= MAX_RESENDS) {
        return res.status(429).json({
          success: false,
          message: "Maximum resend limit reached. Please wait 15 minutes and try again."
        });
      }
      if (existing.lastResendAt) {
        const elapsed = (Date.now() - existing.lastResendAt.getTime()) / 1000;
        if (elapsed < RESEND_WAIT_S) {
          return res.status(429).json({
            success: false,
            message: `Please wait ${Math.ceil(RESEND_WAIT_S - elapsed)} more seconds before requesting a new code.`,
            waitSeconds: Math.ceil(RESEND_WAIT_S - elapsed)
          });
        }
      }
    }

    const otp       = generateOTP();
    const otpHash   = await bcrypt.hash(otp, 10);
    const otpExpiry = new Date(Date.now() + OTP_TTL_MS);

    await DeletionOTP.findOneAndUpdate(
      { userId: req.userId },
      {
        userId: req.userId,
        otpHash,
        otpExpiry,
        attempts:     0,
        $inc:         { resendCount: existing ? 1 : 0 },
        lastResendAt: existing ? new Date() : undefined,
        createdAt:    new Date()
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Send to email from DB — never the email from the request
    try {
      await sendOTPEmail(user.email, user.displayName, otp);
    } catch (emailErr) {
      await DeletionOTP.deleteOne({ userId: req.userId }).catch(() => {});
      console.error("[Deletion OTP] Email failed:", emailErr.message);
      return res.status(503).json({
        success: false,
        message: "Could not send the verification email. Please try again."
      });
    }

    res.json({
      success:    true,
      message:    "A deletion verification code has been sent to your registered email.",
      expiresAt:  otpExpiry.toISOString(),
      maskedEmail: maskEmail(user.email)
    });
  } catch (err) {
    next(err);
  }
};

const maskEmail = (email) => {
  const [local, domain] = email.split("@");
  const visible = local.slice(0, Math.min(3, local.length));
  return `${visible}***@${domain}`;
};

// ── DELETE /api/deletion/confirm ──────────────────────────────────────────────
export const confirmDeletion = async (req, res, next) => {
  try {
    const { otp } = req.body;

    if (!otp || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: "Please enter a valid 6-digit code." });
    }

    // Always fetch user identity from DB — never trust client-sent userId
    const user = await User.findById(req.userId).select("email displayName profilePicture");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const record = await DeletionOTP.findOne({ userId: req.userId });
    if (!record) {
      return res.status(404).json({
        success: false,
        message: "No pending deletion request. Please request a new code.",
        expired: true
      });
    }

    if (record.otpExpiry < new Date()) {
      await DeletionOTP.deleteOne({ _id: record._id });
      return res.status(410).json({
        success: false,
        message: "Verification code has expired. Please request a new one.",
        expired: true
      });
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await DeletionOTP.deleteOne({ _id: record._id });
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Please wait and try again.",
        locked: true
      });
    }

    const match = await bcrypt.compare(otp, record.otpHash);
    if (!match) {
      record.attempts += 1;
      await record.save();
      const remaining = MAX_ATTEMPTS - record.attempts;
      return res.status(400).json({
        success: false,
        message: remaining > 0
          ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many incorrect attempts.",
        attemptsLeft: remaining
      });
    }

    // ── OTP verified — perform permanent deletion ─────────────────────────────
    const userId = req.userId;

    // 1. Force-disconnect active Socket.IO connections before deleting
    try {
      const io      = getIO();
      const sockets = await io.in(`user:${userId}`).fetchSockets();
      for (const s of sockets) s.disconnect(true);
    } catch { /* non-fatal if IO not ready */ }

    // 2. Collect Cloudinary public_ids to delete (best-effort cleanup)
    const mediaMessages = await Message.find({
      sender: userId,
      messageType: { $in: ["image", "video", "file", "voice"] },
      mediaUrl: { $exists: true, $ne: "" }
    }).select("mediaUrl mimeType").lean();

    const cloudinaryIds = [];
    for (const msg of mediaMessages) {
      const pid = extractPublicId(msg.mediaUrl);
      if (pid) {
        const resourceType = msg.mimeType?.startsWith("image") ? "image"
                           : msg.mimeType?.startsWith("video") ? "video"
                           : "raw";
        cloudinaryIds.push({ public_id: pid, resource_type: resourceType });
      }
    }
    // Also the profile picture
    if (user.profilePicture) {
      const pid = extractPublicId(user.profilePicture);
      if (pid) cloudinaryIds.push({ public_id: pid, resource_type: "image" });
    }

    // 3. Delete Cloudinary assets (non-blocking, best-effort)
    if (cloudinaryIds.length > 0) {
      configCloudinary();
      Promise.all(
        cloudinaryIds.map(({ public_id, resource_type }) =>
          cloudinary.uploader.destroy(public_id, { resource_type }).catch(() => {})
        )
      ).catch(() => {});
    }

    // 4. Database cleanup — ordered to avoid orphans
    await Promise.allSettled([
      // Delete friend relationships
      FriendRequest.deleteMany({ $or: [{ sender: userId }, { receiver: userId }] }),
      // Delete notifications sent to or from this user
      Notification.deleteMany({ $or: [{ recipient: userId }, { sender: userId }] }),
      // Delete call history
      Call.deleteMany({ $or: [{ caller: userId }, { recipient: userId }] }),
      // Delete messages where this user was the RECEIVER (their inbox, no value to anyone)
      Message.deleteMany({ receiver: userId }),
      // Delete the OTP record
      DeletionOTP.deleteOne({ userId }),
      // Delete any pending registration for this email
      PendingRegistration.deleteOne({ email: user.email })
    ]);

    // Remove user from conversation participant lists; drop empty conversations
    const userConvs = await Conversation.find({ participants: userId }).select("_id participants").lean();
    for (const conv of userConvs) {
      const remaining = conv.participants.filter((p) => p.toString() !== userId.toString());
      if (remaining.length === 0) {
        await Conversation.deleteOne({ _id: conv._id });
      } else {
        await Conversation.updateOne({ _id: conv._id }, { $pull: { participants: userId } });
      }
    }

    // 5. Delete the user record — this is the confirmed deletion point
    await User.findByIdAndDelete(userId);

    res.json({ success: true, message: "Account permanently deleted." });
  } catch (err) {
    next(err);
  }
};
