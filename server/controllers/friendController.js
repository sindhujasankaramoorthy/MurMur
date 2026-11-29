// server/controllers/friendController.js
import FriendRequest from "../models/FriendRequest.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { getIO } from "../socket/index.js";

const USER_FIELDS = "displayName username profilePicture bio isOnline";

// Helper: normalize a FriendRequest document into the shape the UI expects
const normalizeRequest = (req, role) => {
  // role: "receiver" means WE received it, so the "other" person is the sender
  const user = role === "receiver" ? req.sender : req.receiver;
  if (!user) return null;
  return {
    id:           req._id.toString(),
    requestId:    req._id.toString(),
    userId:       user._id.toString(),
    displayName:  user.displayName,
    username:     user.username,
    avatar:       user.profilePicture || "",
    bio:          user.bio || "",
    isOnline:     user.isOnline || false,
    mutualFriends: 0,
    sentTime:     new Date(req.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })
  };
};

// ── POST /api/friends/request/:userId ────────────────────────────────────────
export const sendRequest = async (req, res, next) => {
  try {
    const myId     = req.userId;
    const targetId = req.params.userId;

    if (myId === targetId) {
      return res.status(400).json({ success: false, message: "Cannot send a request to yourself" });
    }

    const target = await User.findById(targetId);
    if (!target) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Check if already friends or request already exists (either direction)
    const existing = await FriendRequest.findOne({
      $or: [
        { sender: myId,     receiver: targetId },
        { sender: targetId, receiver: myId     }
      ]
    });

    if (existing?.status === "accepted") {
      return res.status(409).json({ success: false, message: "You are already friends" });
    }
    if (existing?.status === "pending") {
      return res.status(409).json({ success: false, message: "A friend request already exists" });
    }

    const request = await FriendRequest.create({ sender: myId, receiver: targetId });
    await request.populate("sender receiver", USER_FIELDS);

    // Notify the receiver via socket + persistent notification
    try {
      const io = getIO();
      io.to(`user:${targetId}`).emit("friend_request", normalizeRequest(request, "receiver"));

      const notif = await Notification.create({
        recipient: targetId,
        sender:    myId,
        type:      "friend_request",
        message:   `${request.sender.displayName} sent you a friend request`,
        relatedId: request._id
      });
      await notif.populate("sender", "displayName username profilePicture");
      io.to(`user:${targetId}`).emit("notification", notif.toObject());
    } catch { /* socket not ready */ }

    res.status(201).json({
      success: true,
      request: normalizeRequest(request, "sender")
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/friends/requests/received ────────────────────────────────────────
export const getReceivedRequests = async (req, res, next) => {
  try {
    const requests = await FriendRequest.find({
      receiver: req.userId,
      status: "pending"
    })
      .populate("sender", USER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success:  true,
      requests: requests.map((r) => normalizeRequest(r, "receiver")).filter(Boolean)
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/friends/requests/sent ────────────────────────────────────────────
export const getSentRequests = async (req, res, next) => {
  try {
    const requests = await FriendRequest.find({
      sender: req.userId,
      status: "pending"
    })
      .populate("receiver", USER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success:  true,
      requests: requests.map((r) => normalizeRequest(r, "sender")).filter(Boolean)
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/friends/requests/count ──────────────────────────────────────────
export const getPendingCount = async (req, res, next) => {
  try {
    const count = await FriendRequest.countDocuments({
      receiver: req.userId,
      status: "pending"
    });
    res.json({ success: true, count });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/friends/requests/:requestId/accept ────────────────────────────
export const acceptRequest = async (req, res, next) => {
  try {
    const request = await FriendRequest.findOne({
      _id:      req.params.requestId,
      receiver: req.userId,
      status:   "pending"
    }).populate("sender receiver", USER_FIELDS);

    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    // Prevent duplicate acceptance (should not happen, but guard it)
    const alreadyFriends = await FriendRequest.findOne({
      $or: [
        { sender: req.userId,          receiver: request.sender._id },
        { sender: request.sender._id,  receiver: req.userId         }
      ],
      status: "accepted"
    });
    if (alreadyFriends) {
      await request.deleteOne();
      return res.status(409).json({ success: false, message: "Already friends" });
    }

    request.status = "accepted";
    await request.save();

    // Notify the original sender that their request was accepted
    try {
      const io = getIO();
      io.to(`user:${request.sender._id}`).emit("friend_accepted", {
        requestId:   request._id.toString(),
        friend:      normalizeRequest(request, "sender")
      });

      const notif = await Notification.create({
        recipient: request.sender._id,
        sender:    req.userId,
        type:      "friend_accepted",
        message:   `${request.receiver.displayName} accepted your friend request`,
        relatedId: request._id
      });
      await notif.populate("sender", "displayName username profilePicture");
      io.to(`user:${request.sender._id}`).emit("notification", notif.toObject());
    } catch { /* socket not ready */ }

    res.json({
      success: true,
      friend:  normalizeRequest(request, "receiver")
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/friends/requests/:requestId/reject ────────────────────────────
export const rejectRequest = async (req, res, next) => {
  try {
    const request = await FriendRequest.findOne({
      _id:      req.params.requestId,
      receiver: req.userId,
      status:   "pending"
    });

    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    // Delete instead of persisting a rejected state — allows re-requesting later
    await request.deleteOne();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/friends/requests/:requestId  (cancel sent) ───────────────────
export const cancelRequest = async (req, res, next) => {
  try {
    const request = await FriendRequest.findOne({
      _id:    req.params.requestId,
      sender: req.userId,
      status: "pending"
    });

    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    await request.deleteOne();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/friends ──────────────────────────────────────────────────────────
export const getFriends = async (req, res, next) => {
  try {
    const myId = req.userId;

    const records = await FriendRequest.find({
      $or: [{ sender: myId }, { receiver: myId }],
      status: "accepted"
    })
      .populate("sender receiver", USER_FIELDS)
      .sort({ updatedAt: -1 })
      .lean();

    const friends = records
      .map((r) => {
        const other = r.sender._id.toString() === myId ? r.receiver : r.sender;
        if (!other) return null;
        return {
          id:          other._id.toString(),
          requestId:   r._id.toString(),
          displayName: other.displayName,
          username:    other.username,
          avatar:      other.profilePicture || "",
          bio:         other.bio || "",
          isOnline:    other.isOnline || false,
          statusText:  other.isOnline ? "Active now" : "Offline",
          mutualFriends: 0
        };
      })
      .filter(Boolean);

    res.json({ success: true, friends });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/friends/:userId ───────────────────────────────────────────────
export const removeFriend = async (req, res, next) => {
  try {
    const myId     = req.userId;
    const targetId = req.params.userId;

    const result = await FriendRequest.findOneAndDelete({
      $or: [
        { sender: myId,     receiver: targetId },
        { sender: targetId, receiver: myId     }
      ],
      status: "accepted"
    });

    if (!result) {
      return res.status(404).json({ success: false, message: "Friendship not found" });
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
