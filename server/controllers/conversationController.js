// server/controllers/conversationController.js
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";
import mongoose from "mongoose";

const PARTICIPANT_FIELDS = "displayName username profilePicture bio isOnline lastSeenAt privacy";

// GET /api/conversations
export const getConversations = async (req, res, next) => {
  try {
    const userId = req.userId;

    // Fetch user's pinned list and cleared chats in one go
    const me = await User.findById(userId).select("pinnedConversations clearedChats").lean();
    const pinnedSet  = new Set((me?.pinnedConversations || []).map(id => id.toString()));
    const clearedAt  = new Map((me?.clearedChats || []).map(e => [e.conversationId.toString(), e.clearedAt]));

    const allConversations = await Conversation.find({ participants: userId })
      .populate("participants", PARTICIPANT_FIELDS)
      .populate({ path: "lastMessage", select: "content messageType status createdAt sender" })
      .sort({ lastMessageAt: -1 })
      .lean();

    // A cleared chat stays hidden until a newer message arrives
    const conversations = allConversations.filter((conv) => {
      const cleared = clearedAt.get(conv._id.toString());
      return !cleared || (conv.lastMessageAt && conv.lastMessageAt > cleared);
    });

    // Attach unread count + pinned flag per conversation
    const withMeta = await Promise.all(
      conversations.map(async (conv) => {
        const cleared = clearedAt.get(conv._id.toString());
        const [unreadCount, fallbackMsg] = await Promise.all([
          Message.countDocuments({
            conversationId: conv._id,
            receiver: userId,
            status: { $ne: "seen" },
            ...(cleared && { createdAt: { $gt: cleared } })
          }),
          // If lastMessage reference is missing, fetch the most recent one
          !conv.lastMessage
            ? Message.findOne({ conversationId: conv._id })
                .sort({ createdAt: -1 })
                .select("content messageType status createdAt sender")
                .lean()
            : Promise.resolve(null)
        ]);
        return {
          ...conv,
          lastMessage: conv.lastMessage || fallbackMsg,
          unreadCount,
          pinned: pinnedSet.has(conv._id.toString())
        };
      })
    );

    // Pinned conversations always float to the top
    withMeta.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
    });

    res.json({ success: true, conversations: withMeta });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/conversations/:id/pin  — toggle pin for the calling user only
export const togglePin = async (req, res, next) => {
  try {
    const userId = req.userId;
    const convId = req.params.id;

    const conv = await Conversation.findOne({ _id: convId, participants: userId });
    if (!conv) return res.status(404).json({ success: false, message: "Conversation not found" });

    const me = await User.findById(userId).select("pinnedConversations");
    const oid = new mongoose.Types.ObjectId(convId);
    const alreadyPinned = me.pinnedConversations.some(id => id.equals(oid));

    if (alreadyPinned) {
      me.pinnedConversations = me.pinnedConversations.filter(id => !id.equals(oid));
    } else {
      me.pinnedConversations.push(oid);
    }
    await me.save();

    res.json({ success: true, pinned: !alreadyPinned });
  } catch (err) {
    next(err);
  }
};

// POST /api/conversations/:id/clear  — hide messages before now for the calling user only
export const clearChatForUser = async (req, res, next) => {
  try {
    const userId = req.userId;
    const convId = req.params.id;

    const conv = await Conversation.findOne({ _id: convId, participants: userId });
    if (!conv) return res.status(404).json({ success: false, message: "Conversation not found" });

    const oid = new mongoose.Types.ObjectId(convId);
    await User.updateOne(
      { _id: userId, "clearedChats.conversationId": oid },
      { $set: { "clearedChats.$.clearedAt": new Date() } }
    ).then(async (result) => {
      // If no existing entry was updated, push a new one
      if (result.matchedCount === 0) {
        await User.updateOne(
          { _id: userId },
          { $push: { clearedChats: { conversationId: oid, clearedAt: new Date() } } }
        );
      }
    });

    res.json({ success: true });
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
