// server/controllers/conversationController.js
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";

const PARTICIPANT_FIELDS = "displayName username profilePicture bio isOnline";

// GET /api/conversations
export const getConversations = async (req, res, next) => {
  try {
    const userId = req.userId;

    const conversations = await Conversation.find({ participants: userId })
      .populate("participants", PARTICIPANT_FIELDS)
      .populate({ path: "lastMessage", select: "content messageType status createdAt sender" })
      .sort({ lastMessageAt: -1 })
      .lean();

    // Attach unread count per conversation
    const withUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversationId: conv._id,
          receiver: userId,
          status: { $ne: "seen" }
        });
        return { ...conv, unreadCount };
      })
    );

    res.json({ success: true, conversations: withUnread });
  } catch (err) {
    next(err);
  }
};

// POST /api/conversations  — create or return existing 1-on-1 conversation
export const createOrGetConversation = async (req, res, next) => {
  try {
    const myId = req.userId;
    const { participantId } = req.body;

    if (!participantId) {
      return res.status(400).json({ success: false, message: "participantId is required" });
    }
    if (participantId === myId) {
      return res.status(400).json({ success: false, message: "Cannot start a conversation with yourself" });
    }

    const otherUser = await User.findById(participantId).select(PARTICIPANT_FIELDS);
    if (!otherUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Only friends can open a conversation
    const friendship = await FriendRequest.findOne({
      $or: [
        { sender: myId, receiver: participantId },
        { sender: participantId, receiver: myId }
      ],
      status: "accepted"
    });
    if (!friendship) {
      return res.status(403).json({ success: false, message: "You can only message friends" });
    }

    // Find existing 1-on-1 conversation
    let conv = await Conversation.findOne({
      participants: { $all: [myId, participantId], $size: 2 }
    })
      .populate("participants", PARTICIPANT_FIELDS)
      .populate({ path: "lastMessage", select: "content messageType status createdAt sender" })
      .lean();

    if (!conv) {
      const created = await Conversation.create({ participants: [myId, participantId] });
      conv = await Conversation.findById(created._id)
        .populate("participants", PARTICIPANT_FIELDS)
        .populate({ path: "lastMessage", select: "content messageType status createdAt sender" })
        .lean();
    }

    res.status(200).json({ success: true, conversation: { ...conv, unreadCount: 0 } });
  } catch (err) {
    next(err);
  }
};
