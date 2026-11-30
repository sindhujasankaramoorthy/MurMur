// server/controllers/userController.js
import { v2 as cloudinary } from "cloudinary";
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";

const PUBLIC_FIELDS = "displayName username profilePicture bio isOnline createdAt";

// Compute friendship status between myId and another user
const getFriendshipStatus = async (myId, otherId) => {
  const myIdStr    = myId.toString();
  const otherIdStr = otherId.toString();
  if (myIdStr === otherIdStr) return "self";

  const req = await FriendRequest.findOne({
    $or: [
      { sender: myIdStr,   receiver: otherIdStr },
      { sender: otherIdStr, receiver: myIdStr   }
    ]
  }).lean();

  if (!req) return "none";
  if (req.status === "accepted") return "friends";
  if (req.status === "pending") {
    return req.sender.toString() === myIdStr ? "sent" : "received";
  }
  return "none";
};

// ── GET /api/users/search?q= ──────────────────────────────────────────────────
// Used by ConversationList new-message search (Build 8 — returns friends only now)
export const searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;
    const myId  = req.userId;

    if (!q || q.trim().length < 1) {
      return res.json({ success: true, users: [] });
    }

    const regex = new RegExp(q.trim(), "i");

    const users = await User.find({
      _id: { $ne: myId },
      $or: [{ username: regex }, { displayName: regex }]
    })
      .select(PUBLIC_FIELDS)
      .limit(10)
      .lean();

    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/users?q=&page=1&limit=20 ────────────────────────────────────────
// Discover People — paginated, includes friendship status per user
export const discoverUsers = async (req, res, next) => {
  try {
    const myId  = req.userId;
    const q     = req.query.q?.trim() || "";
    const page  = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const skip  = (page - 1) * limit;

    const filter = { _id: { $ne: myId } };
    if (q) {
      const regex = new RegExp(q, "i");
      filter.$or = [{ username: regex }, { displayName: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter).select(PUBLIC_FIELDS).skip(skip).limit(limit).lean(),
      User.countDocuments(filter)
    ]);

    if (users.length === 0) {
      return res.json({ success: true, users: [], total: 0, page, hasMore: false });
    }

    // Bulk-fetch relevant FriendRequests to avoid N queries
    const userIds = users.map((u) => u._id.toString());
    const requests = await FriendRequest.find({
      $or: [
        { sender:   myId, receiver: { $in: userIds } },
        { receiver: myId, sender:   { $in: userIds } }
      ]
    }).lean();

    // Build status map: otherId → status
    const statusMap = {};
    for (const r of requests) {
      const other =
        r.sender.toString() === myId.toString() ? r.receiver.toString() : r.sender.toString();
      if (r.status === "accepted") {
        statusMap[other] = "friends";
      } else if (r.status === "pending") {
        statusMap[other] = r.sender.toString() === myId.toString() ? "sent" : "received";
      }
    }

    const enriched = users.map((u) => ({
      id:               u._id.toString(),
      _id:              u._id.toString(),
      displayName:      u.displayName,
      username:         u.username,
      avatar:           u.profilePicture || "",
      profilePicture:   u.profilePicture || "",
      bio:              u.bio || "",
      isOnline:         u.isOnline || false,
      statusText:       u.isOnline ? "Active now" : "Offline",
      joinedDate:       u.createdAt
        ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
        : "Recently",
      friendshipStatus: statusMap[u._id.toString()] || "none"
    }));

    res.json({
      success: true,
      users:   enriched,
      total,
      page,
      hasMore: skip + limit < total
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/users/:userId ────────────────────────────────────────────────────
export const getUserProfile = async (req, res, next) => {
  try {
    const myId     = req.userId;
    const targetId = req.params.userId;

    const user = await User.findById(targetId).select(PUBLIC_FIELDS).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const friendshipStatus = await getFriendshipStatus(myId, targetId);

    res.json({
      success: true,
      user: {
        id:               user._id.toString(),
        _id:              user._id.toString(),
        displayName:      user.displayName,
        username:         user.username,
        avatar:           user.profilePicture || "",
        bio:              user.bio || "",
        isOnline:         user.isOnline || false,
        statusText:       user.isOnline ? "Active now" : "Offline",
        joinedDate:       user.createdAt
          ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
          : "Recently",
        friendshipStatus
      }
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/users/me ───────────────────────────────────────────────────────
// Update the authenticated user's own profile (displayName, bio, birthdate, avatar).
export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const { displayName, bio, birthdate } = req.body;

    if (displayName !== undefined) {
      const name = displayName.trim();
      if (!name || name.length > 50) {
        return res.status(400).json({ success: false, message: "Display name must be 1–50 characters." });
      }
      user.displayName = name;
    }

    if (bio !== undefined) {
      if (bio.length > 160) {
        return res.status(400).json({ success: false, message: "Bio cannot exceed 160 characters." });
      }
      user.bio = bio.trim();
    }

    if (birthdate !== undefined) {
      if (birthdate === "" || birthdate === null) {
        user.birthdate = null;
      } else {
        const d = new Date(birthdate);
        if (isNaN(d.getTime())) {
          return res.status(400).json({ success: false, message: "Invalid birthdate." });
        }
        // Must be in the past and at least 8 years ago
        const minAge = new Date();
        minAge.setFullYear(minAge.getFullYear() - 8);
        if (d > minAge) {
          return res.status(400).json({ success: false, message: "You must be at least 8 years old." });
        }
        user.birthdate = d;
      }
    }

    // Avatar upload — only if a file was attached
    if (req.file) {
      const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!allowed.includes(req.file.mimetype)) {
        return res.status(400).json({ success: false, message: "Avatar must be a JPEG, PNG or WebP image." });
      }
      if (req.file.size > 5 * 1024 * 1024) {
        return res.status(400).json({ success: false, message: "Avatar image must be under 5 MB." });
      }

      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key:    process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure:     true
      });

      const b64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
      try {
        const result = await cloudinary.uploader.upload(b64, {
          folder:         "pingup/avatars",
          resource_type:  "image",
          transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }]
        });
        user.profilePicture = result.secure_url;
      } catch (cloudErr) {
        return res.status(502).json({ success: false, message: "Avatar upload failed. Please try again." });
      }
    }

    await user.save({ validateBeforeSave: true });

    res.json({
      success: true,
      message: "Profile updated.",
      user: {
        _id:            user._id,
        displayName:    user.displayName,
        username:       user.username,
        email:          user.email,
        profilePicture: user.profilePicture,
        bio:            user.bio,
        birthdate:      user.birthdate,
        isOnline:       user.isOnline,
        createdAt:      user.createdAt
      }
    });
  } catch (err) {
    next(err);
  }
};
