// server/socket/index.js
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

// userId → Set of socketIds (supports multiple tabs)
const onlineUsers = new Map();
let _io = null;

export const getIO = () => {
  if (!_io) throw new Error("Socket.IO not yet initialized");
  return _io;
};

const addOnlineUser = (userId, socketId) => {
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socketId);
};

const removeOnlineUser = (userId, socketId) => {
  if (!onlineUsers.has(userId)) return false;
  const sockets = onlineUsers.get(userId);
  sockets.delete(socketId);
  if (sockets.size === 0) {
    onlineUsers.delete(userId);
    return true; // user is now fully offline
  }
  return false;
};

export const isUserOnline = (userId) => {
  const s = onlineUsers.get(userId?.toString());
  return s ? s.size > 0 : false;
};

export const initSocket = (httpServer) => {
  _io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true
    }
  });
  const io = _io;

  // ── Auth middleware ──────────────────────────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.userId;

    // Personal notification room
    socket.join(`user:${userId}`);
    addOnlineUser(userId, socket.id);

    try {
      await User.findByIdAndUpdate(userId, { isOnline: true });
    } catch { /* non-fatal */ }

    // Tell everyone else this user came online
    socket.broadcast.emit("user_online", userId);

    // ── join_conversation ────────────────────────────────────────────────────
    socket.on("join_conversation", async (conversationId) => {
      try {
        const conv = await Conversation.findOne({
          _id: conversationId,
          participants: userId
        });
        if (!conv) return socket.emit("error", { message: "Not a participant" });
        socket.join(`conv:${conversationId}`);
      } catch { /* ignore */ }
    });

    // ── send_message ─────────────────────────────────────────────────────────
    socket.on("send_message", async ({
      conversationId, content, tempId,
      messageType: rawType, mediaUrl, originalFileName, fileSize, mimeType, voiceDuration,
      replyTo: rawReplyTo
    }) => {
      const isMedia = rawType && rawType !== "text";

      // Validation
      if (!isMedia) {
        if (!content || !content.trim() || content.length > 2000) return;
      } else {
        if (!mediaUrl || !["image", "video", "file", "voice"].includes(rawType)) return;
      }

      try {
        const conv = await Conversation.findOne({
          _id: conversationId,
          participants: userId
        }).populate("participants", "_id");

        if (!conv) return socket.emit("error", { message: "Conversation not found" });

        const receiverId = conv.participants
          .find((p) => p._id.toString() !== userId)?._id;
        if (!receiverId) return;

        // Validate & sanitise replyTo snapshot
        let replyToPayload;
        if (rawReplyTo?.messageId && /^[0-9a-f]{24}$/i.test(rawReplyTo.messageId)) {
          const allowedTypes = ["text","image","video","file","voice"];
          replyToPayload = {
            messageId:   rawReplyTo.messageId,
            senderId:    rawReplyTo.senderId,
            senderName:  String(rawReplyTo.senderName  || "").slice(0, 100),
            content:     String(rawReplyTo.content     || "").slice(0, 500),
            messageType: allowedTypes.includes(rawReplyTo.messageType) ? rawReplyTo.messageType : "text",
            mediaUrl:    typeof rawReplyTo.mediaUrl === "string" ? rawReplyTo.mediaUrl : undefined
          };
        }

        const message = await Message.create({
          sender:           userId,
          receiver:         receiverId,
          conversationId,
          content:          isMedia ? (content?.trim() || "") : content.trim(),
          messageType:      isMedia ? rawType : "text",
          status:           isUserOnline(receiverId.toString()) ? "delivered" : "sent",
          ...(isMedia && { mediaUrl, originalFileName, fileSize, mimeType }),
          ...(rawType === "voice" && voiceDuration != null && { voiceDuration }),
          ...(replyToPayload && { replyTo: replyToPayload })
        });

        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          lastMessageAt: message.createdAt
        });

        await message.populate("sender", "displayName username profilePicture");

        const payload = { ...message.toObject(), tempId: tempId ?? null };

        // Deliver to conversation room (both users who have it open)
        io.to(`conv:${conversationId}`).emit("new_message", payload);

        // Also deliver to receiver's personal room (they might not be in conv room)
        io.to(`user:${receiverId}`).emit("new_message", payload);

        // Push a notification if the receiver is not currently in this conversation
        try {
          const sender = await User.findById(userId).select("displayName username").lean();
          const preview = isMedia
            ? (rawType === "voice" ? "🎤 Voice message" : rawType === "image" ? "📷 Image" : rawType === "video" ? "🎬 Video" : "📎 File")
            : (message.content.length > 60 ? message.content.slice(0, 60) + "…" : message.content);
          const notif = await Notification.create({
            recipient: receiverId,
            sender:    userId,
            type:      "new_message",
            message:   `${sender?.displayName || "Someone"}: ${preview}`,
            relatedId: conversationId
          });
          await notif.populate("sender", "displayName username profilePicture");
          io.to(`user:${receiverId}`).emit("notification", notif.toObject());
        } catch { /* non-fatal */ }

      } catch (err) {
        console.error("[socket] send_message error:", err.message);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    // ── react_message ────────────────────────────────────────────────────────
    socket.on("react_message", async ({ messageId, emoji }) => {
      const ALLOWED = ["❤️","😂","😍","😮","😢","👍","🙏","🔥","🎉","👎"];
      if (!messageId || !ALLOWED.includes(emoji)) return;
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        // Verify reactor is a conversation participant
        const conv = await Conversation.findOne({
          _id: message.conversationId,
          participants: userId
        });
        if (!conv) return;

        const reactions = message.reactions || [];
        const existingIdx = reactions.findIndex(r => r.userId.toString() === userId);

        if (existingIdx >= 0 && reactions[existingIdx].emoji === emoji) {
          // Same emoji → toggle off
          reactions.splice(existingIdx, 1);
        } else {
          // Different emoji or no prior reaction → replace / add
          if (existingIdx >= 0) reactions.splice(existingIdx, 1);
          reactions.push({ userId, emoji });
        }

        message.reactions = reactions;
        await message.save();

        const receiverId = conv.participants.find(p => p.toString() !== userId);
        const payload = {
          messageId:      message._id.toString(),
          conversationId: message.conversationId.toString(),
          reactions:      reactions.map(r => ({ userId: r.userId.toString(), emoji: r.emoji }))
        };

        io.to(`conv:${message.conversationId}`).emit("message_reaction", payload);
        if (receiverId) io.to(`user:${receiverId}`).emit("message_reaction", payload);
      } catch (err) {
        console.error("[socket] react_message error:", err.message);
      }
    });

    // ── edit_message ─────────────────────────────────────────────────────────
    socket.on("edit_message", async ({ messageId, content }) => {
      if (!messageId || typeof content !== "string" || !content.trim() || content.length > 2000) return;
      try {
        const message = await Message.findById(messageId);
        if (!message) return;
        if (message.sender.toString() !== userId) return;   // only sender
        if (message.messageType !== "text") return;          // text only

        const conv = await Conversation.findOne({
          _id: message.conversationId,
          participants: userId
        });
        if (!conv) return;

        message.content  = content.trim();
        message.editedAt = new Date();
        await message.save();

        const receiverId = conv.participants.find(p => p.toString() !== userId);
        const payload = {
          messageId:      message._id.toString(),
          conversationId: message.conversationId.toString(),
          content:        message.content,
          editedAt:       message.editedAt
        };

        io.to(`conv:${message.conversationId}`).emit("message_edited", payload);
        if (receiverId) io.to(`user:${receiverId}`).emit("message_edited", payload);
      } catch (err) {
        console.error("[socket] edit_message error:", err.message);
      }
    });

    // ── delete_message ───────────────────────────────────────────────────────
    socket.on("delete_message", async ({ messageId }) => {
      if (!messageId) return;
      try {
        const message = await Message.findById(messageId);
        if (!message) return;
        if (message.sender.toString() !== userId) return;   // only sender

        const conv = await Conversation.findOne({
          _id: message.conversationId,
          participants: userId
        });
        if (!conv) return;

        const conversationId = message.conversationId.toString();

        // Soft-delete: mark deleted, wipe content so the placeholder shows for both sides
        message.deletedForEveryone = true;
        message.content  = "";
        message.mediaUrl = undefined;
        await message.save();

        const receiverId = conv.participants.find(p => p.toString() !== userId);
        const payload = { messageId, conversationId, deletedForEveryone: true };

        io.to(`conv:${conversationId}`).emit("message_deleted", payload);
        if (receiverId) io.to(`user:${receiverId}`).emit("message_deleted", payload);
      } catch (err) {
        console.error("[socket] delete_message error:", err.message);
      }
    });

    // ── mark_message_seen ────────────────────────────────────────────────────
    socket.on("mark_message_seen", async ({ conversationId }) => {
      try {
        await Message.updateMany(
          { conversationId, receiver: userId, status: { $ne: "seen" } },
          { status: "seen" }
        );

        const conv = await Conversation.findById(conversationId);
        if (!conv) return;
        const senderId = conv.participants.find((p) => p.toString() !== userId);

        io.to(`user:${senderId}`).emit("message_seen", { conversationId });
        io.to(`conv:${conversationId}`).emit("message_seen", { conversationId });
      } catch { /* ignore */ }
    });

    // ── typing events ────────────────────────────────────────────────────────
    socket.on("typing_start", ({ conversationId }) => {
      socket.to(`conv:${conversationId}`).emit("user_typing", { conversationId, userId });
    });

    socket.on("typing_stop", ({ conversationId }) => {
      socket.to(`conv:${conversationId}`).emit("user_stopped_typing", { conversationId, userId });
    });

    // ── disconnect ───────────────────────────────────────────────────────────
    socket.on("disconnect", async () => {
      const wentOffline = removeOnlineUser(userId, socket.id);
      if (wentOffline) {
        try { await User.findByIdAndUpdate(userId, { isOnline: false }); } catch { /* ignore */ }
        socket.broadcast.emit("user_offline", userId);
      }
    });
  });

  return io;
};
