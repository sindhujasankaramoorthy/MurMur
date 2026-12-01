// server/controllers/qrController.js
import crypto from "crypto";
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";

const generateToken = () => crypto.randomBytes(16).toString("hex"); // 32-char hex

// ── Simple in-memory rate limiter for QR lookups ──────────────────────────────
// Keyed by user, not IP: behind Render's proxy every client shares the proxy's address.
const lookupRateMap = new Map(); // userId → { count, resetAt }
export const qrLookupRateLimit = (req, res, next) => {
  const key = req.userId;
  const now = Date.now();
  let entry = lookupRateMap.get(key);
  if (!entry || now > entry.resetAt) {
    if (lookupRateMap.size > 10_000) {
      for (const [k, v] of lookupRateMap) if (now > v.resetAt) lookupRateMap.delete(k);
    }
    entry = { count: 0, resetAt: now + 60_000 };
  }
  entry.count++;
  lookupRateMap.set(key, entry);
  if (entry.count > 15) {
    return res.status(429).json({ success: false, message: "Too many QR lookups. Please wait a minute." });
  }
  next();
};

// ── GET /api/qr/my-code ───────────────────────────────────────────────────────
// Returns the authenticated user's QR token (creates one if missing).
export const getMyQR = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select("qrToken displayName username");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    if (!user.qrToken) {
      user.qrToken = generateToken();
      await user.save();
    }

    res.json({ success: true, token: user.qrToken });
  } catch (err) { next(err); }
};

// ── POST /api/qr/regenerate ───────────────────────────────────────────────────
// Invalidates the old QR token and issues a new one.
export const regenerateQR = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    user.qrToken = generateToken();
    await user.save();

    res.json({ success: true, token: user.qrToken });
  } catch (err) { next(err); }
};

// ── GET /api/qr/lookup/:token ─────────────────────────────────────────────────
// Validates a QR token and returns the owner's public profile + friendship status.
// Never exposes email, password, or private fields.
export const lookupQR = async (req, res, next) => {
  try {
    const { token } = req.params;

    // Validate token format: 32 lowercase hex chars
    if (!token || !/^[a-f0-9]{32}$/.test(token)) {
      return res.status(400).json({ success: false, message: "Invalid QR code format" });
    }

    const target = await User.findOne({ qrToken: token })
      .select("displayName username profilePicture bio isOnline createdAt")
      .lean();

    if (!target) {
      return res.status(404).json({ success: false, message: "User not found or QR code has been regenerated" });
    }

    const myId        = req.userId.toString();
    const targetId    = target._id.toString();

    if (myId === targetId) {
      return res.json({
        success: true,
        user: {
          id:          targetId,
          displayName: target.displayName,
          username:    target.username,
          avatar:      target.profilePicture || "",
          bio:         target.bio || "",
          isOnline:    target.isOnline || false,
        },
        friendshipStatus: "self",
        requestId: null
      });
    }

    // Determine friendship status
    const existing = await FriendRequest.findOne({
      $or: [
        { sender: myId,    receiver: targetId },
        { sender: targetId, receiver: myId   }
      ]
    }).lean();

    let friendshipStatus = "none";
    if (existing) {
      if (existing.status === "accepted") {
        friendshipStatus = "friends";
      } else if (existing.status === "pending") {
        friendshipStatus = existing.sender.toString() === myId ? "sent" : "received";
      }
    }

    res.json({
      success: true,
      user: {
        id:          targetId,
        displayName: target.displayName,
        username:    target.username,
        avatar:      target.profilePicture || "",
        bio:         target.bio || "",
        isOnline:    target.isOnline || false,
      },
      friendshipStatus,
      requestId: existing?._id?.toString() || null
    });
  } catch (err) { next(err); }
};
