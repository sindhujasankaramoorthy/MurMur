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

// callId → { callerId, recipientId, type, startedAt, timeout, answered, answeredAt,
//            callerSocketId, recipientSocketId, graceTimer }
const activeCalls = new Map();

const RING_TIMEOUT_MS      = 30_000;
const CALL_ACK_TIMEOUT_MS  = 2_000;
// How long a dropped socket may take to come back before an active call is ended
const CALL_GRACE_MS        = 10_000;
// A connected device that hasn't acknowledged a message by then is treated as asleep → push
const DELIVERY_ACK_WAIT_MS = 4_000;

// userId → Set of socketIds (supports multiple tabs)
const onlineUsers = new Map();
let _io = null;

// No process survives a restart, so nobody can be online until their socket reconnects
export const resetPresence = () =>
  User.updateMany({ isOnline: true }, { isOnline: false, lastSeenAt: new Date() }).catch(() => {});

const getFriendIds = async (userId) => {
  const rows = await FriendRequest.find({
    status: "accepted",
    $or: [{ sender: userId }, { receiver: userId }]
  }).select("sender receiver").lean();
  return rows.map((r) => (r.sender.toString() === userId ? r.receiver : r.sender).toString());
};

const emitToFriends = async (io, userId, event) => {
  try {
    const me = await User.findById(userId).select("privacy.onlineStatus").lean();
    if (me?.privacy?.onlineStatus === "nobody") return;
    const friendIds = await getFriendIds(userId);
    if (friendIds.length) io.to(friendIds.map((id) => `user:${id}`)).emit(event, userId);
  } catch { /* non-fatal */ }
};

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

const findActiveCallForUser = (uid) => {
  for (const [callId, call] of activeCalls) {
    if (call.callerId === uid || call.recipientId === uid) return callId;
  }
  return null;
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
    // Array of rooms → each socket receives the event once even if it is in several
    io.to([`user:${callerId}`, `user:${recipientId}`]).emit("new_message", payload);

    // Only a call nobody answered is "missed"; a declined call was seen by the recipient
    if (callData.status === "missed") {
      try {
        const callerUser = await User.findById(callerId).select("displayName profilePicture").lean();
        const text = `Missed ${callData.callType || "voice"} call from ${callerUser?.displayName || "Someone"}`;
        const notif = await Notification.create({
          recipient: recipientId,
          sender:    callerId,
          type:      "missed_call",
          message:   text,
          relatedId: conv._id
        });
        await notif.populate("sender", "displayName username profilePicture");
        io.to(`user:${recipientId}`).emit("notification", notif.toObject());

        if (!isUserOnline(recipientId)) {
          const recipientDoc = await User.findById(recipientId).select("pushSubscriptions");
          sendPushToUser(recipientDoc, {
            type:           "missed_call",
            title:          "Missed call",
            body:           text,
            icon:           callerUser?.profilePicture || "/icons/icon-192.png",
            conversationId: conv._id.toString(),
            url:            `/dashboard/chat?conv=${conv._id}`
          }).catch(() => {});
        }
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
        ? (process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || "http://localhost:5173")
        : (origin, cb) => cb(null, origin || "*"),
      credentials: true
    },
    // Detect phones that vanished (backgrounded, lost signal) within ~20s instead of ~45s
    pingInterval: 10_000,
    pingTimeout:  10_000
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

  // Send call events to the device taking part; fall back to every device of that user
  const toCaller    = (call) => io.to(call.callerSocketId || `user:${call.callerId}`);
  const toRecipient = (call) => io.to(call.recipientSocketId || `user:${call.recipientId}`);

  const startRingTimeout = (callId) => {
    const call = activeCalls.get(callId);
    if (!call) return;
    clearTimeout(call.timeout);
    call.timeout = setTimeout(() => {
      const c = activeCalls.get(callId);
      if (!c || c.answered) return;
      activeCalls.delete(callId);
      toCaller(c).emit("call_timeout", { callId });
      io.to(`user:${c.recipientId}`).emit("call_cancelled", { callId });
      Call.create({
        callId, caller: c.callerId, recipient: c.recipientId,
        type: c.type, status: "missed", startedAt: c.startedAt
      }).catch(() => {});
      createCallMessage(io, c.callerId, c.recipientId, {
        callId, callType: c.type, status: "missed", duration: 0
      });
    }, Math.max(0, RING_TIMEOUT_MS - (Date.now() - call.startedAt.getTime())));
  };

  const finishCall = (callId, reason) => {
    const call = activeCalls.get(callId);
    if (!call) return;
    clearTimeout(call.timeout);
    clearTimeout(call.graceTimer);
    activeCalls.delete(callId);

    const endedAt  = new Date();
    const duration = call.answeredAt ? Math.round((endedAt - call.answeredAt) / 1000) : 0;
    const payload  = { callId, duration, ...(reason && { reason }) };
    toCaller(call).emit("call_ended", payload);
    toRecipient(call).emit("call_ended", payload);

    const callStatus = call.answered ? "completed" : "missed";
    Call.create({
      callId, caller: call.callerId, recipient: call.recipientId,
      type: call.type, status: callStatus,
      startedAt: call.startedAt, answeredAt: call.answeredAt, endedAt, duration
    }).catch(() => {});
    createCallMessage(io, call.callerId, call.recipientId, {
      callId, callType: call.type, status: callStatus, duration
    });
  };

  const sendIncomingCall = async (callId, sockets) => {
    const call = activeCalls.get(callId);
    if (!call) return { delivered: false };
    const caller = await User.findById(call.callerId).select("displayName profilePicture").lean();
    const payload = {
      callId,
      callerId:     call.callerId,
      callerName:   caller?.displayName || "Unknown",
      callerAvatar: caller?.profilePicture || "",
      type:         call.type
    };
    // Ring every device; one ack is enough to know the call reached the user
    const acks = await Promise.all(sockets.map((s) =>
      new Promise((resolve) => {
        s.timeout(CALL_ACK_TIMEOUT_MS).emit("call_incoming", payload, (err) => resolve(!err));
      })
    ));
    return { delivered: acks.some(Boolean), caller };
  };

  io.on("connection", (socket) => {
    const userId = socket.userId;
    const firstSocket = !onlineUsers.has(userId);
    const connectedAt = new Date();

    // Personal notification room
    socket.join(`user:${userId}`);
    addOnlineUser(userId, socket.id);

    // Handlers are registered before any await below, so no early event or disconnect is lost
    socket.once("disconnect", () => onDisconnect());
    setImmediate(async () => {
      if (!isUserOnline(userId)) return; // already disconnected again
      try {
        await User.findByIdAndUpdate(userId, { isOnline: true });
      } catch { /* non-fatal */ }

      if (firstSocket) emitToFriends(io, userId, "user_online");

      // Which friends are online right now (events only cover changes after this point)
      try {
        const friendIds = await getFriendIds(userId);
        const visible = await User.find({
          _id: { $in: friendIds.filter(isUserOnline) },
          "privacy.onlineStatus": { $ne: "nobody" }
        }).select("_id").lean();
        socket.emit("online_users", visible.map((u) => u._id.toString()));
      } catch { /* non-fatal */ }

      // ── Deliver pending messages ─────────────────────────────────────────────
      // Backlog from before this connection reaches the device via the conversation list it
      // loads now; anything newer arrives as new_message and is confirmed by the device's ack.
      try {
        const backlog = { receiver: userId, status: "sent", createdAt: { $lt: connectedAt } };
        const pendingMsgs = await Message.find(backlog).lean();
        if (pendingMsgs.length > 0) {
          await Message.updateMany({ _id: { $in: pendingMsgs.map((m) => m._id) }, status: "sent" }, { status: "delivered" });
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

      // ── Calls: resume after a brief drop, or ring a device opened from a push ──
      for (const [callId, call] of activeCalls) {
        if (call.graceTimer && (call.callerId === userId || call.recipientId === userId)) {
          clearTimeout(call.graceTimer);
          call.graceTimer = null;
          if (call.callerId === userId) call.callerSocketId = socket.id;
          else call.recipientSocketId = socket.id;
        } else if (!call.answered && call.recipientId === userId) {
          sendIncomingCall(callId, [socket])
            .then(({ delivered }) => { if (delivered && activeCalls.has(callId)) toCaller(call).emit("call_ringing", { callId }); })
            .catch(() => {});
        }
      }
    });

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

        // Every device of both users, once each. The status stays "sent" (one grey tick)
        // until a recipient device acknowledges with message_delivery_ack.
        io.to([`user:${receiverId}`, `user:${userId}`]).emit("new_message", payload);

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

          // Web Push when no device will show it: offline now, or connected but asleep (no ack)
          const sendPush = async () => {
            const recipientDoc = await User.findById(receiverId).select("pushSubscriptions");
            if (!recipientDoc?.pushSubscriptions?.length) return;
            await sendPushToUser(recipientDoc, {
              type:           "new_message",
              title:          sender?.displayName || "New message",
              body:           preview,
              icon:           sender?.profilePicture || "/icons/icon-192.png",
              conversationId: conversationId.toString(),
              url:            `/dashboard/chat?conv=${conversationId}`
            });
          };
          if (!isUserOnline(receiverId.toString())) {
            sendPush().catch(() => {});
          } else {
            setTimeout(async () => {
              try {
                const still = await Message.exists({ _id: message._id, status: "sent" });
                if (still) await sendPush();
              } catch { /* non-fatal */ }
            }, DELIVERY_ACK_WAIT_MS);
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
        // Several recipient devices may ack; only the first one changes the status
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

        io.to([`user:${userId}`, `user:${receiverId}`]).emit("message_reaction", payload);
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

        io.to([`user:${userId}`, `user:${receiverId}`]).emit("message_edited", payload);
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

        io.to([`user:${userId}`, `user:${receiverId}`]).emit("message_deleted", payload);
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

        io.to(`user:${senderId}`).emit("message_seen", { conversationId, readerId: userId });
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
        activeCalls.set(callId, {
          callerId:          userId,
          recipientId,
          type,
          startedAt:         new Date(),
          timeout:           null,
          answered:          false,
          callerSocketId:    socket.id,
          recipientSocketId: null,
          graceTimer:        null
        });

        // Tell caller: "Calling…" (call is being placed, not yet ringing)
        socket.emit("call_calling", { callId });
        startRingTimeout(callId);

        const recipientSockets = await io.in(`user:${recipientId}`).fetchSockets();
        const { delivered, caller } = recipientSockets.length
          ? await sendIncomingCall(callId, recipientSockets)
          : { delivered: false, caller: await User.findById(userId).select("displayName profilePicture").lean() };

        if (!activeCalls.has(callId)) return; // cancelled while we were ringing
        if (delivered) {
          socket.emit("call_ringing", { callId });
          return;
        }

        // Offline, or connected but asleep: wake the phone with a push. When the app opens,
        // the connection handler re-sends call_incoming while the call is still ringing.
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
      if (!call || call.callerId !== userId || call.answered) return;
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
      call.answered          = true;
      call.answeredAt        = new Date();
      call.recipientSocketId = socket.id;
      // Stop the ringing on the recipient's other devices
      socket.to(`user:${userId}`).emit("call_cancelled", { callId, reason: "answered_elsewhere" });
      toCaller(call).emit("call_accepted", { callId });
    });

    // ── call_decline ─────────────────────────────────────────────────────────
    socket.on("call_decline", ({ callId }) => {
      const call = callId && activeCalls.get(callId);
      if (!call || call.recipientId !== userId || call.answered) return;
      clearTimeout(call.timeout);
      activeCalls.delete(callId);
      toCaller(call).emit("call_declined", { callId });
      socket.to(`user:${userId}`).emit("call_cancelled", { callId });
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
      finishCall(callId);
    });

    // Signaling only flows between the two devices bound to the call
    const isCallerSocket    = (call) => call.callerId === userId && call.callerSocketId === socket.id;
    const isRecipientSocket = (call) => call.recipientId === userId && call.recipientSocketId === socket.id;

    // ── call_offer (SDP) ─────────────────────────────────────────────────────
    // Also used mid-call for ICE restarts after a network change
    socket.on("call_offer", ({ callId, sdp }) => {
      const call = callId && activeCalls.get(callId);
      if (!call || !call.answered || !isCallerSocket(call)) return;
      toRecipient(call).emit("call_offer", { callId, sdp });
    });

    // ── call_answer (SDP) ────────────────────────────────────────────────────
    socket.on("call_answer", ({ callId, sdp }) => {
      const call = callId && activeCalls.get(callId);
      if (!call || !isRecipientSocket(call)) return;
      toCaller(call).emit("call_answer", { callId, sdp });
    });

    // ── call_ice_candidate ───────────────────────────────────────────────────
    socket.on("call_ice_candidate", ({ callId, candidate }) => {
      const call = callId && activeCalls.get(callId);
      if (!call) return;
      if (isCallerSocket(call))         toRecipient(call).emit("call_ice_candidate", { callId, candidate });
      else if (isRecipientSocket(call)) toCaller(call).emit("call_ice_candidate", { callId, candidate });
    });

    // ── disconnect ───────────────────────────────────────────────────────────
    const onDisconnect = async () => {
      const wentOffline = removeOnlineUser(userId, socket.id);

      const callId = findActiveCallForUser(userId);
      const call = callId && activeCalls.get(callId);
      if (call) {
        const isCallerDevice = call.callerSocketId === socket.id;
        const isAnsweringDevice = call.recipientSocketId === socket.id;
        // A ringing recipient going away is handled by the ring timeout (and push);
        // a dropped device in the call gets a short grace period to reconnect.
        if (isCallerDevice || isAnsweringDevice) {
          clearTimeout(call.graceTimer);
          call.graceTimer = setTimeout(() => finishCall(callId, "disconnected"), CALL_GRACE_MS);
        }
      }

      if (wentOffline) {
        try { await User.findByIdAndUpdate(userId, { isOnline: false, lastSeenAt: new Date() }); } catch { /* ignore */ }
        if (!isUserOnline(userId)) emitToFriends(io, userId, "user_offline");
      }
    };
  });

  return io;
};
