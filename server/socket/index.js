// server/socket/index.js
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import FriendRequest from "../models/FriendRequest.js";
import Call from "../models/Call.js";
import { sendPushToUser } from "../utils/push.js";

// callId → { callerId, recipientId, type, startedAt, timeout, answered, answeredAt }
const activeCalls = new Map();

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

// ── Create a "call" message in the shared conversation ──────────────────────
const createCallMessage = async (io, callerId, recipientId, callData) => {
  try {
    // Find or create the 1-on-1 conversation
    let conv = await Conversation.findOne({
      participants: { $all: [callerId, recipientId] }
    });
    if (!conv) {
      conv = await Conversation.create({ participants: [callerId, recipientId] });
    }

    const msg = await Message.create({
      sender:         callerId,
      receiver:       recipientId,
      conversationId: conv._id,
      messageType:    "call",
      status:         "delivered",
      callData
    });

    await Conversation.findByIdAndUpdate(conv._id, {
      lastMessage:   msg._id,
      lastMessageAt: msg.createdAt
    });

    await msg.populate("sender", "displayName username profilePicture");
    const payload = msg.toObject();
    io.to(`conv:${conv._id}`).emit("new_message", payload);
    io.to(`user:${callerId}`).emit("new_message", payload);
    io.to(`user:${recipientId}`).emit("new_message", payload);

    // Notify recipient for missed/declined calls
    if (callData.status === "missed" || callData.status === "declined") {
      try {
        const callerUser = await User.findById(callerId).select("displayName").lean();
        const notif = await Notification.create({
          recipient: recipientId,
          sender:    callerId,
          type:      "missed_call",
          message:   `Missed ${callData.callType || "voice"} call from ${callerUser?.displayName || "Someone"}`,
          relatedId: conv._id
        });
        await notif.populate("sender", "displayName username profilePicture");
        io.to(`user:${recipientId}`).emit("notification", notif.toObject());
      } catch { /* non-fatal */ }
    }
  } catch (err) {
    console.error("[socket] createCallMessage error:", err.message);
  }
};

export const initSocket = (httpServer) => {
  _io = new Server(httpServer, {
    cors: {
      origin: process.env.NODE_ENV === "production"
        ? (process.env.CLIENT_ORIGIN || "http://localhost:5173")
        : (origin, cb) => cb(null, origin || "*"),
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

    // ── Deliver pending messages ───────────────────────────────────────────────
    // Any message where receiver=me and status still "sent" → mark delivered
    try {
      const pendingMsgs = await Message.find({ receiver: userId, status: "sent" }).lean();
      if (pendingMsgs.length > 0) {
        await Message.updateMany({ receiver: userId, status: "sent" }, { status: "delivered" });
        // Group by sender and notify each sender
        const bySender = {};
        for (const m of pendingMsgs) {
          const sid = m.sender.toString();
          if (!bySender[sid]) bySender[sid] = [];
          bySender[sid].push({ messageId: m._id.toString(), conversationId: m.conversationId.toString() });
        }
        for (const [senderId, deliveries] of Object.entries(bySender)) {
          io.to(`user:${senderId}`).emit("messages_delivered", { deliveries });
        }
      }
    } catch { /* non-fatal */ }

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
      locationData: rawLocation,
      replyTo: rawReplyTo
    }) => {
      const isMedia    = rawType && rawType !== "text";
      const isLocation = rawType === "location";

      if (!isMedia) {
        if (!content || !content.trim() || content.length > 2000) return;
      } else if (isLocation) {
        if (!rawLocation || typeof rawLocation.lat !== "number" || typeof rawLocation.lng !== "number") return;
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

        // Always create as "sent" — deliver when recipient's socket confirms receipt
        // Build locationData payload (sanitised)
        let locationPayload;
        if (isLocation && rawLocation) {
          locationPayload = {
            lat:      rawLocation.lat,
            lng:      rawLocation.lng,
            label:    String(rawLocation.label || "").slice(0, 300),
            accuracy: typeof rawLocation.accuracy === "number" ? rawLocation.accuracy : undefined,
            isLive:   Boolean(rawLocation.isLive),
            duration: typeof rawLocation.duration === "number" ? rawLocation.duration : undefined,
            expiresAt: rawLocation.expiresAt ? new Date(rawLocation.expiresAt) : undefined,
            stopped:  false
          };
        }

        const message = await Message.create({
          sender:           userId,
          receiver:         receiverId,
          conversationId,
          content:          isMedia ? (content?.trim() || "") : content.trim(),
          messageType:      isMedia ? rawType : "text",
          status:           "sent",
          ...(isMedia && !isLocation && { mediaUrl, originalFileName, fileSize, mimeType }),
          ...(rawType === "voice" && voiceDuration != null && { voiceDuration }),
          ...(locationPayload && { locationData: locationPayload }),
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

        // Deliver to receiver's personal room
        io.to(`user:${receiverId}`).emit("new_message", payload);

        // If recipient is online right now, mark as delivered immediately
        if (isUserOnline(receiverId.toString())) {
          await Message.findByIdAndUpdate(message._id, { status: "delivered" });
          socket.emit("message_delivered", {
            messageId:      message._id.toString(),
            conversationId: conversationId.toString()
          });
        }

        // In-app + push notification
        try {
          const sender = await User.findById(userId).select("displayName username profilePicture").lean();
          const preview = isMedia
            ? (rawType === "voice" ? "🎤 Voice message" : rawType === "image" ? "📷 Image" : rawType === "video" ? "🎬 Video" : rawType === "location" ? "📍 Location" : "📎 File")
            : (message.content.length > 60 ? message.content.slice(0, 60) + "…" : message.content);
          const notif = await Notification.create({
            recipient: receiverId,
            sender:    userId,
            type:      "new_message",
            message:   `${sender?.displayName || "Someone"}: ${preview}`,
            relatedId: conversationId
          });
          await notif.populate("sender", "displayName username profilePicture");
          io.to(`user:${receiverId}`).emit("notification", {
            ...notif.toObject(),
            conversationId: conversationId.toString()
          });

          // Web Push for offline / backgrounded users
          if (!isUserOnline(receiverId.toString())) {
            const recipientDoc = await User.findById(receiverId).select("pushSubscriptions");
            if (recipientDoc?.pushSubscriptions?.length) {
              sendPushToUser(recipientDoc, {
                type:          "new_message",
                title:         sender?.displayName || "New message",
                body:          preview,
                icon:          sender?.profilePicture || "/icons/icon-192.png",
                conversationId: conversationId.toString(),
                url:           `/dashboard/chat?conv=${conversationId}`
              }).catch(() => {});
            }
          }
        } catch { /* non-fatal */ }

      } catch (err) {
        console.error("[socket] send_message error:", err.message);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    // ── message_delivery_ack ──────────────────────────────────────────────────
    // Recipient emits this when they receive a message (for precise delivery tracking)
    socket.on("message_delivery_ack", async ({ messageId, conversationId }) => {
      if (!messageId) return;
      try {
        const msg = await Message.findOneAndUpdate(
          { _id: messageId, receiver: userId, status: "sent" },
          { status: "delivered" },
          { new: true }
        );
        if (!msg) return;
        io.to(`user:${msg.sender}`).emit("message_delivered", {
          messageId:      messageId.toString(),
          conversationId: (conversationId || msg.conversationId).toString()
        });
      } catch { /* ignore */ }
    });

    // ── location_update (live location) ─────────────────────────────────────
    socket.on("location_update", async ({ messageId, conversationId, lat, lng }) => {
      if (!messageId || typeof lat !== "number" || typeof lng !== "number") return;
      try {
        const msg = await Message.findOneAndUpdate(
          { _id: messageId, sender: userId, messageType: "location", "locationData.isLive": true, "locationData.stopped": false },
          { "locationData.lat": lat, "locationData.lng": lng },
          { new: false }
        );
        if (!msg) return;
        io.to(`conv:${conversationId}`).emit("location_updated", { messageId, lat, lng });
      } catch { /* ignore */ }
    });

    // ── location_stop ────────────────────────────────────────────────────────
    socket.on("location_stop", async ({ messageId, conversationId }) => {
      if (!messageId) return;
      try {
        const msg = await Message.findOneAndUpdate(
          { _id: messageId, sender: userId, messageType: "location" },
          { "locationData.stopped": true },
          { new: false }
        );
        if (!msg) return;
        io.to(`conv:${conversationId}`).emit("location_stopped", { messageId });
      } catch { /* ignore */ }
    });

    // ── react_message ────────────────────────────────────────────────────────
    socket.on("react_message", async ({ messageId, emoji }) => {
      const ALLOWED = ["❤️","😂","😍","😮","😢","👍","🙏","🔥","🎉","👎"];
      if (!messageId || !ALLOWED.includes(emoji)) return;
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const conv = await Conversation.findOne({
          _id: message.conversationId,
          participants: userId
        });
        if (!conv) return;

        const reactions = message.reactions || [];
        const existingIdx = reactions.findIndex(r => r.userId.toString() === userId);

        if (existingIdx >= 0 && reactions[existingIdx].emoji === emoji) {
          reactions.splice(existingIdx, 1);
        } else {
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
        if (message.sender.toString() !== userId) return;
        if (message.messageType !== "text") return;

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
        if (message.sender.toString() !== userId) return;

        const conv = await Conversation.findOne({
          _id: message.conversationId,
          participants: userId
        });
        if (!conv) return;

        const conversationId = message.conversationId.toString();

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
        const updated = await Message.find(
          { conversationId, receiver: userId, status: { $ne: "seen" } }
        ).lean();

        if (updated.length === 0) return;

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

    // ── CALL SIGNALING ───────────────────────────────────────────────────────

    const findActiveCallForUser = (uid) => {
      for (const [callId, call] of activeCalls) {
        if (call.callerId === uid || call.recipientId === uid) return callId;
      }
      return null;
    };

    // ── call_initiate ────────────────────────────────────────────────────────
    socket.on("call_initiate", async ({ recipientId, type = "voice" }) => {
      if (!recipientId || !["voice", "video"].includes(type)) return;
      if (recipientId === userId) return;

      try {
        const friendship = await FriendRequest.findOne({
          status: "accepted",
          $or: [
            { sender: userId, receiver: recipientId },
            { sender: recipientId, receiver: userId }
          ]
        });
        if (!friendship) {
          return socket.emit("call_error", { message: "You can only call friends." });
        }

        if (findActiveCallForUser(userId)) {
          return socket.emit("call_error", { message: "You are already in a call." });
        }
        if (findActiveCallForUser(recipientId)) {
          return socket.emit("call_busy", { recipientId });
        }

        const callId = randomUUID();
        const caller = await User.findById(userId)
          .select("displayName username profilePicture").lean();

        // Store call in activeCalls immediately
        activeCalls.set(callId, {
          callerId:    userId,
          recipientId,
          type,
          startedAt:   new Date(),
          timeout:     null,
          answered:    false
        });

        // Tell caller: "Calling…" (call is being placed, not yet ringing)
        socket.emit("call_calling", { callId });

        const incomingPayload = {
          callId,
          callerId:     userId,
          callerName:   caller?.displayName || "Unknown",
          callerAvatar: caller?.profilePicture || "",
          type
        };

        // Try to reach recipient with delivery confirmation per socket
        const recipientSockets = await io.in(`user:${recipientId}`).fetchSockets();

        if (!recipientSockets.length) {
          // Recipient is offline — send push notification then keep "Calling…" with timeout
          try {
            const recipientDoc = await User.findById(recipientId).select("pushSubscriptions");
            if (recipientDoc?.pushSubscriptions?.length) {
              sendPushToUser(recipientDoc, {
                type:  "incoming_call",
                title: `Incoming ${type} call`,
                body:  `${caller?.displayName || "Someone"} is calling you`,
                icon:  caller?.profilePicture || "/icons/icon-192.png",
                callId,
                url:   "/dashboard"
              }).catch(() => {});
            }
          } catch { /* non-fatal */ }
          const call = activeCalls.get(callId);
          if (call) {
            call.timeout = setTimeout(() => {
              const c = activeCalls.get(callId);
              if (!c || c.answered) return;
              activeCalls.delete(callId);
              io.to(`user:${c.callerId}`).emit("call_timeout", { callId });
              Call.create({
                callId, caller: c.callerId, recipient: c.recipientId,
                type: c.type, status: "missed", startedAt: c.startedAt
              }).catch(() => {});
              createCallMessage(io, c.callerId, c.recipientId, {
                callId, callType: c.type, status: "missed", duration: 0
              });
            }, 15_000);
          }
          return;
        }

        // Recipient has at least one socket — try to deliver with ack
        let delivered = false;
        for (const rSocket of recipientSockets) {
          try {
            await new Promise((resolve, reject) => {
              rSocket.timeout(2000).emit("call_incoming", incomingPayload, (err) => {
                if (err) reject(err); else resolve();
              });
            });
            delivered = true;
            break;
          } catch { /* try next socket */ }
        }

        if (!delivered) {
          // Sockets exist but couldn't confirm delivery — fall back to broadcast
          io.to(`user:${recipientId}`).emit("call_incoming", incomingPayload);
        }

        // Recipient's device received the notification → upgrade caller to "Ringing"
        socket.emit("call_ringing", { callId });

        // 30-second ring timeout
        const call = activeCalls.get(callId);
        if (call) {
          call.timeout = setTimeout(() => {
            const c = activeCalls.get(callId);
            if (!c || c.answered) return;
            activeCalls.delete(callId);
            io.to(`user:${c.callerId}`).emit("call_timeout", { callId });
            io.to(`user:${c.recipientId}`).emit("call_cancelled", { callId });
            Call.create({
              callId, caller: c.callerId, recipient: c.recipientId,
              type: c.type, status: "missed", startedAt: c.startedAt
            }).catch(() => {});
            createCallMessage(io, c.callerId, c.recipientId, {
              callId, callType: c.type, status: "missed", duration: 0
            });
          }, 30_000);
        }

      } catch (err) {
        console.error("[socket] call_initiate error:", err.message);
        socket.emit("call_error", { message: "Failed to initiate call." });
      }
    });

    // ── call_cancel ──────────────────────────────────────────────────────────
    socket.on("call_cancel", ({ callId: rawCallId }) => {
      // callId may be null if cancel fires before call_calling is received by client
      const callId = rawCallId || findActiveCallForUser(userId);
      const call = callId && activeCalls.get(callId);
      if (!call || call.callerId !== userId) return;
      clearTimeout(call.timeout);
      activeCalls.delete(callId);
      io.to(`user:${call.recipientId}`).emit("call_cancelled", { callId });
      Call.create({
        callId, caller: call.callerId, recipient: call.recipientId,
        type: call.type, status: "cancelled", startedAt: call.startedAt
      }).catch(() => {});
      createCallMessage(io, call.callerId, call.recipientId, {
        callId, callType: call.type, status: "cancelled", duration: 0
      });
    });

    // ── call_accept ──────────────────────────────────────────────────────────
    socket.on("call_accept", ({ callId }) => {
      const call = callId && activeCalls.get(callId);
      if (!call || call.recipientId !== userId || call.answered) return;
      clearTimeout(call.timeout);
      call.answered   = true;
      call.answeredAt = new Date();
      io.to(`user:${call.callerId}`).emit("call_accepted", { callId });
    });

    // ── call_decline ─────────────────────────────────────────────────────────
    socket.on("call_decline", ({ callId }) => {
      const call = callId && activeCalls.get(callId);
      if (!call || call.recipientId !== userId) return;
      clearTimeout(call.timeout);
      activeCalls.delete(callId);
      io.to(`user:${call.callerId}`).emit("call_declined", { callId });
      Call.create({
        callId, caller: call.callerId, recipient: call.recipientId,
        type: call.type, status: "declined", startedAt: call.startedAt
      }).catch(() => {});
      createCallMessage(io, call.callerId, call.recipientId, {
        callId, callType: call.type, status: "declined", duration: 0
      });
    });

    // ── call_end ─────────────────────────────────────────────────────────────
    socket.on("call_end", ({ callId: rawCallId }) => {
      const callId = rawCallId || findActiveCallForUser(userId);
      const call = callId && activeCalls.get(callId);
      if (!call) return;
      if (call.callerId !== userId && call.recipientId !== userId) return;
      clearTimeout(call.timeout);
      activeCalls.delete(callId);

      const endedAt  = new Date();
      const duration = call.answeredAt
        ? Math.round((endedAt - call.answeredAt) / 1000)
        : 0;

      io.to(`user:${call.callerId}`).emit("call_ended", { callId, duration });
      io.to(`user:${call.recipientId}`).emit("call_ended", { callId, duration });

      const callStatus = call.answered ? "completed" : "missed";
      Call.create({
        callId, caller: call.callerId, recipient: call.recipientId,
        type:       call.type,
        status:     callStatus,
        startedAt:  call.startedAt,
        answeredAt: call.answeredAt,
        endedAt,
        duration
      }).catch(() => {});
      createCallMessage(io, call.callerId, call.recipientId, {
        callId, callType: call.type, status: callStatus, duration
      });
    });

    // ── call_offer (SDP) ─────────────────────────────────────────────────────
    socket.on("call_offer", ({ callId, sdp }) => {
      const call = callId && activeCalls.get(callId);
      if (!call || call.callerId !== userId) return;
      io.to(`user:${call.recipientId}`).emit("call_offer", { callId, sdp });
    });

    // ── call_answer (SDP) ────────────────────────────────────────────────────
    socket.on("call_answer", ({ callId, sdp }) => {
      const call = callId && activeCalls.get(callId);
      if (!call || call.recipientId !== userId) return;
      io.to(`user:${call.callerId}`).emit("call_answer", { callId, sdp });
    });

    // ── call_ice_candidate ───────────────────────────────────────────────────
    socket.on("call_ice_candidate", ({ callId, candidate }) => {
      const call = callId && activeCalls.get(callId);
      if (!call) return;
      const isCaller    = call.callerId    === userId;
      const isRecipient = call.recipientId === userId;
      if (!isCaller && !isRecipient) return;
      const targetId = isCaller ? call.recipientId : call.callerId;
      io.to(`user:${targetId}`).emit("call_ice_candidate", { callId, candidate });
    });

    // ── disconnect ───────────────────────────────────────────────────────────
    socket.on("disconnect", async () => {
      const callId = findActiveCallForUser(userId);
      if (callId) {
        const call = activeCalls.get(callId);
        if (call) {
          clearTimeout(call.timeout);
          activeCalls.delete(callId);
          const otherId  = call.callerId === userId ? call.recipientId : call.callerId;
          const endedAt  = new Date();
          const duration = call.answeredAt
            ? Math.round((endedAt - call.answeredAt) / 1000)
            : 0;
          io.to(`user:${otherId}`).emit("call_ended", { callId, duration, reason: "disconnected" });
          const callStatus = call.answered ? "completed" : "missed";
          Call.create({
            callId, caller: call.callerId, recipient: call.recipientId,
            type: call.type, status: callStatus,
            startedAt: call.startedAt, answeredAt: call.answeredAt,
            endedAt, duration
          }).catch(() => {});
          createCallMessage(io, call.callerId, call.recipientId, {
            callId, callType: call.type, status: callStatus, duration
          });
        }
      }

      const wentOffline = removeOnlineUser(userId, socket.id);
      if (wentOffline) {
        try { await User.findByIdAndUpdate(userId, { isOnline: false, lastSeenAt: new Date() }); } catch { /* ignore */ }
        socket.broadcast.emit("user_offline", userId);
      }
    });
  });

  return io;
};
