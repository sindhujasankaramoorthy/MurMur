// server/controllers/messageController.js
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";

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

    const query = { conversationId };
    if (before) query.createdAt = { $lt: new Date(before) };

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
