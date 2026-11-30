// server/controllers/messageController.js
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";

// GET /api/messages/:conversationId
export const getMessages = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { conversationId } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const before = req.query.before; // createdAt cursor for pagination

    const conv = await Conversation.findOne({
      _id: conversationId,
      participants: userId
    });
    if (!conv) {
      return res.status(403).json({ success: false, message: "Conversation not found" });
    }

    // Apply per-user clear-chat filter
    const me = await User.findById(userId).select("clearedChats").lean();
    const cleared = (me?.clearedChats || []).find(
      (c) => c.conversationId.toString() === conversationId
    );

    const query = { conversationId };
    if (before) query.createdAt = { $lt: new Date(before) };
    if (cleared?.clearedAt) {
      query.createdAt = { ...(query.createdAt || {}), $gt: cleared.clearedAt };
    }

    const messages = await Message.find(query)
      .populate("sender", "displayName username profilePicture")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    // Return in chronological order
    messages.reverse();

    res.json({ success: true, messages });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/search/:conversationId?q=...&before=<ISO>&limit=20
export const searchMessages = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { conversationId } = req.params;
    const { q, before, limit: rawLimit = 20 } = req.query;
    const limit = Math.min(parseInt(rawLimit) || 20, 100);

    if (!q || !q.trim()) {
      return res.status(400).json({ success: false, message: "Query required" });
    }

    const conv = await Conversation.findOne({ _id: conversationId, participants: userId });
    if (!conv) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const filter = {
      conversationId,
      messageType: "text",
      deletedForEveryone: { $ne: true },
      content: { $regex: q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }
    };
    if (before) filter.createdAt = { $lt: new Date(before) };

    const messages = await Message.find(filter)
      .populate("sender", "displayName username profilePicture")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const total = await Message.countDocuments(filter);

    res.json({ success: true, messages: messages.reverse(), total, hasMore: messages.length === limit });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/messages/:messageId
export const deleteMessage = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ success: false, message: "Message not found" });
    }
    if (message.sender.toString() !== userId) {
      return res.status(403).json({ success: false, message: "Cannot delete someone else's message" });
    }

    await message.deleteOne();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
