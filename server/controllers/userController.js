// server/controllers/userController.js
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
