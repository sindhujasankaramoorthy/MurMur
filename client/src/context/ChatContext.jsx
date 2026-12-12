// client/src/context/ChatContext.jsx
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { useSocket } from "./SocketContext";
import api from "../api/client";
import { getNotifSettings } from "../pages/Settings";
import { setActiveConvId } from "../utils/activeConv";

export const ChatContext = createContext();

export const PRESET_BUBBLE_COLORS = [
  { id: "insta-gradient", name: "Insta Gradient", color: "linear-gradient(135deg, #5B51D8 0%, #833AB4 52%, #C13584 100%)" },
  { id: "insta-blue",     name: "Direct Blue",    color: "#3797F0" },
  { id: "violet",         name: "Electric Violet",color: "#7657F6" },
  { id: "rose",           name: "Insta Berry",    color: "#E1306C" },
  { id: "emerald",        name: "Fresh Mint",     color: "#10B981" },
  { id: "amber",          name: "Sunset Gold",    color: "#F59E0B" },
  { id: "default",        name: "Classic Slate",  color: "#50638F" }
];

export const PRESET_WALLPAPERS = [
  { id: "none",           name: "Pure Black",     bgClass: "bg-light-bg dark:bg-dark-bg",                                                                                                                                                                                       preview: "#000000" },
  { id: "mesh-soft",      name: "Insta Dusk",     bgClass: "bg-gradient-to-br from-[#EAE6F8] via-[#F4F3FB] to-[#E3E8F8] dark:from-[#120D1D] dark:via-[#000000] dark:to-[#190D1C]",                                                                                             preview: "linear-gradient(135deg, #2D1B4E, #000000)" },
  { id: "gradient-sunset", name: "Sunset Glow",   bgClass: "bg-gradient-to-tr from-[#FBE8E8] via-[#F6EEFA] to-[#E5ECF9] dark:from-[#26111B] dark:via-[#09090B] dark:to-[#101829]",                                                                                             preview: "linear-gradient(135deg, #3D1628, #101829)" },
  { id: "dots-minimal",   name: "Subtle Grid",    bgClass: "bg-light-bg dark:bg-dark-bg bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] dark:bg-[radial-gradient(#262626_1px,transparent_1px)] [background-size:16px_16px]",                                                   preview: "#000000 radial-gradient(#3F3F46 1px, transparent 1px) 0 0 / 12px 12px" },
  { id: "dark-mesh",      name: "Midnight Flow",  bgClass: "bg-gradient-to-br from-[#121212] via-[#000000] to-[#1A1A2E]",                                                                                                                                                       preview: "linear-gradient(135deg, #121212, #1A1A2E)" }
];

// ── Helpers ──────────────────────────────────────────────────────────────────

const formatMessageDate = (dateStr) => {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const mapMessage = (msg) => ({
  id:               (msg._id || msg.id)?.toString(),
  senderId:         (msg.sender?._id || msg.sender)?.toString(),
  type:             msg.messageType || "text",
  text:             msg.content || "",
  timestamp:        new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  date:             formatMessageDate(msg.createdAt),
  status:           msg.status === "seen" ? "read" : msg.status,
  // Media fields
  mediaUrl:         msg.mediaUrl         || null,
  originalFileName: msg.originalFileName || null,
  fileSize:         msg.fileSize         || null,
  mimeType:         msg.mimeType         || null,
  // Legacy fields kept for backward compat with old mock messages
  fileName:         msg.fileName        || msg.originalFileName || null,
  voiceDuration:    msg.voiceDuration   || null,
  reactions:        (msg.reactions || []).map(r => ({
    userId: (r.userId?._id || r.userId)?.toString(),
    emoji:  r.emoji
  })),
  replyTo: msg.replyTo?.messageId ? {
    messageId:   msg.replyTo.messageId?.toString(),
    senderId:    msg.replyTo.senderId?.toString(),
    senderName:  msg.replyTo.senderName  || "",
    content:     msg.replyTo.content     || "",
    messageType: msg.replyTo.messageType || "text",
    mediaUrl:    msg.replyTo.mediaUrl    || null
  } : null,
  editedAt:           msg.editedAt           || null,
  deletedForEveryone: msg.deletedForEveryone || false,
  callData:           msg.callData           || null,
  locationData:       msg.locationData       || null
});

const DEFAULT_AVATAR = "";

const mapConversation = (conv, currentUserId) => {
  const otherParticipant = (conv.participants || []).find(
    (p) => (p._id || p)?.toString() !== currentUserId?.toString()
  );
  if (!otherParticipant) return null;

  const participantId = (otherParticipant._id || otherParticipant)?.toString();
  const isPopulated = typeof otherParticipant === "object" && otherParticipant.displayName;

  const participant = isPopulated
    ? {
        id:         participantId,
        displayName: otherParticipant.displayName,
        username:   otherParticipant.username,
        avatar:     otherParticipant.profilePicture || DEFAULT_AVATAR,
        bio:        otherParticipant.bio || "",
        isOnline:   otherParticipant.isOnline || false,
        statusText: otherParticipant.isOnline ? "Active now" : "Offline"
      }
    : null;

  const rawLastMsg = conv.lastMessage;
  const lastMessage =
    rawLastMsg && typeof rawLastMsg === "object" && rawLastMsg.createdAt
      ? {
          text:      rawLastMsg.content || "",
          type:      rawLastMsg.messageType || "text",
          timestamp: new Date(rawLastMsg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          status:    rawLastMsg.status || "sent",
          senderId:  (rawLastMsg.sender?._id || rawLastMsg.sender)?.toString() || null
        }
      : null;

  const lastAt = conv.lastMessageAt || conv.updatedAt || conv.createdAt;

  return {
    id:           (conv._id || conv.id)?.toString(),
    participantId,
    participant,
    pinned:       conv.pinned || false,
    unreadCount:  conv.unreadCount || 0,
    updatedAt:    lastAt
      ? new Date(lastAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "Just now",
    updatedAtMs:  lastAt ? new Date(lastAt).getTime() : 0,
    messages:     [],   // populated on demand via messages state
    lastMessage
  };
};

// Is an ID a MongoDB ObjectId (24 hex chars)?
const isObjectId = (id) => typeof id === "string" && /^[0-9a-f]{24}$/.test(id);

// ── Provider ──────────────────────────────────────────────────────────────────

export const ChatProvider = ({ children, initialUser }) => {
  const { socket, onlineUserIds } = useSocket();

  // ── Current user ────────────────────────────────────────────────────────────
  const [currentUser, setCurrentUser] = useState(() => {
    if (initialUser) return initialUser;
    try {
      const saved = localStorage.getItem("murmur-profile");
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  useEffect(() => {
    if (initialUser) {
      setCurrentUser(initialUser);
      try { localStorage.setItem("murmur-profile", JSON.stringify(initialUser)); }
      catch (e) { console.warn("Failed syncing profile", e); }
    }
  }, [initialUser?.id]);

  const defaultBubbleColor = PRESET_BUBBLE_COLORS[0].color;

  // ── Real-API conversations + messages (seeded from localStorage cache for instant load) ──
  const [conversations, setConversations] = useState(() => {
    try {
      const uid = initialUser?.id;
      if (!uid) return [];
      const cached = localStorage.getItem(`murmur-cache-convs-${uid}`);
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [messages, setMessages] = useState({});               // { convId: Message[] }
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [typingIndicators, setTypingIndicators] = useState({}); // { convId: boolean }
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const clearReplyingTo = useCallback(() => setReplyingTo(null), []);

  // Ref so async socket callbacks always read the latest active conv id
  const activeConversationIdRef = useRef(activeConversationId);
  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  // ── Friend system state (seeded from localStorage cache, synced from API) ────
  const [friends, setFriends] = useState(() => {
    try {
      const uid = initialUser?.id;
      if (!uid) return [];
      const cached = localStorage.getItem(`murmur-cache-friends-${uid}`);
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [friendRequests, setFriendRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);

  // ── Chat theme customization (persisted) ─────────────────────────────────────
  const [chatCustomization, setChatCustomization] = useState(() => {
    try {
      const saved = localStorage.getItem("murmur-chat-theme-v2");
      return saved ? JSON.parse(saved) : { bubbleColor: defaultBubbleColor, wallpaperId: "none", customWallpaperUrl: "" };
    } catch { return { bubbleColor: defaultBubbleColor, wallpaperId: "none", customWallpaperUrl: "" }; }
  });

  // ── Persist localStorage (friends/theme) ─────────────────────────────────────
  useEffect(() => {
    try { localStorage.setItem("murmur-chat-theme-v2", JSON.stringify(chatCustomization)); }
    catch (e) { console.warn("Failed saving chat customization", e); }
  }, [chatCustomization]);

  useEffect(() => {
    try { localStorage.setItem("murmur-profile", JSON.stringify(currentUser)); }
    catch (e) { console.warn("Failed saving user profile", e); }
  }, [currentUser]);

  // Friends/requests are now backed by the API — no localStorage persistence needed

  // ── Load conversations from API ───────────────────────────────────────────────
  const loadConversations = useCallback(async () => {
    if (!currentUser?.id) return;
    // Only show spinner when we have nothing cached yet
    if (conversations.length === 0) setConversationsLoading(true);
    try {
      const data = await api.get("/conversations");
      const mapped = (data.conversations || [])
        .map((c) => mapConversation(c, currentUser.id))
        .filter(Boolean);
      setConversations(mapped);
      try {
        localStorage.setItem(`murmur-cache-convs-${currentUser.id}`, JSON.stringify(mapped));
      } catch {}
    } catch (err) {
      console.error("[ChatContext] loadConversations:", err.message);
    } finally {
      setConversationsLoading(false);
    }
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // ── Load friends & requests from API ──────────────────────────────────────────
  const loadFriends = useCallback(async () => {
    if (!currentUser?.id) return;
    if (friends.length === 0) setFriendsLoading(true);
    try {
      const [friendsData, receivedData, sentData] = await Promise.all([
        api.get("/friends"),
        api.get("/friends/requests/received"),
        api.get("/friends/requests/sent")
      ]);
      const apiFriends  = friendsData.friends || [];
      const apiRequests = receivedData.requests || [];
      const apiSent     = sentData.requests || [];

      setFriends(apiFriends);
      try {
        localStorage.setItem(`murmur-cache-friends-${currentUser.id}`, JSON.stringify(apiFriends));
      } catch {}
      // Merge: keep any socket-added entries the API might not yet know about
      setFriendRequests((prev) => {
        const ids = new Set(apiRequests.map((r) => r.id));
        const socketOnly = prev.filter((r) => !ids.has(r.id));
        return [...apiRequests, ...socketOnly];
      });
      setSentRequests((prev) => {
        const ids = new Set(apiSent.map((r) => r.id));
        const socketOnly = prev.filter((r) => !ids.has(r.id));
        return [...apiSent, ...socketOnly];
      });
    } catch (err) {
      console.error("[ChatContext] loadFriends:", err.message);
    } finally {
      setFriendsLoading(false);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  // ── Sync online status (conversations + friends) from socket ─────────────────
  useEffect(() => {
    setConversations((prev) =>
      prev.map((c) => {
        if (!c.participant) return c;
        const isNowOnline = onlineUserIds.has(c.participant.id);
        if (c.participant.isOnline === isNowOnline) return c;
        return {
          ...c,
          participant: {
            ...c.participant,
            isOnline:   isNowOnline,
            statusText: isNowOnline ? "Active now" : "Offline"
          }
        };
      })
    );
    setFriends((prev) =>
      prev.map((f) => {
        const isNowOnline = onlineUserIds.has(f.id);
        if (f.isOnline === isNowOnline) return f;
        return { ...f, isOnline: isNowOnline, statusText: isNowOnline ? "Active now" : "Offline" };
      })
    );
  }, [onlineUserIds]);

  // ── Socket event handlers ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (rawMsg) => {
      const convId    = rawMsg.conversationId?.toString();
      const myId      = currentUser?.id?.toString();
      if (!convId) return;

      const mapped = mapMessage(rawMsg);
      const isActiveConv = convId === activeConversationIdRef.current;
      const isMine = (rawMsg.sender?._id || rawMsg.sender)?.toString() === myId;

      setMessages((prev) => {
        const existing = prev[convId] || [];
        // Replace optimistic temp message if tempId matches
        if (rawMsg.tempId !== null && rawMsg.tempId !== undefined) {
          const tempId = `temp_${rawMsg.tempId}`;
          const idx = existing.findIndex((m) => m.id === tempId);
          if (idx >= 0) {
            const updated = [...existing];
            updated[idx] = mapped;
            return { ...prev, [convId]: updated };
          }
        }
        if (existing.some((m) => m.id === mapped.id)) return prev;
        return { ...prev, [convId]: [...existing, mapped] };
      });

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          return {
            ...c,
            unreadCount: isActiveConv ? 0 : c.unreadCount + 1,
            lastMessage: {
              text:      rawMsg.content || (rawMsg.messageType === "call" ? "📞 Call" : rawMsg.messageType === "location" ? "📍 Location" : ""),
              type:      rawMsg.messageType || "text",
              timestamp: mapped.timestamp,
              status:    mapped.status || "sent",
              senderId:  mapped.senderId
            },
            updatedAt:   mapped.timestamp,
            updatedAtMs: Date.now()
          };
        })
      );

      // Auto-start live location tracking when our own live location message is confirmed
      if (isMine && rawMsg.messageType === "location" && rawMsg.locationData?.isLive && !rawMsg.locationData?.stopped) {
        const ref = liveLocRef.current;
        // Only start if not already tracking this message
        if (ref.messageId !== mapped.id) {
          startLiveLocationTracking(mapped.id, convId, rawMsg.locationData.duration || 0);
        }
      }

      // Emit delivery ack for messages from others (not my own messages)
      if (!isMine && mapped.id && rawMsg.status !== "seen") {
        socket?.emit("message_delivery_ack", { messageId: mapped.id, conversationId: convId });
      }

      // Auto-mark as seen if this conversation is currently open and read receipts enabled
      if (!isMine && isActiveConv && document.visibilityState === "visible" && getNotifSettings().readReceipts) {
        socket?.emit("mark_message_seen", { conversationId: convId });
      }
    };

    // Single message marked delivered
    const handleMessageDelivered = ({ messageId, conversationId }) => {
      const convId = conversationId?.toString();
      if (!convId) return;
      setMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).map((m) =>
          m.id === messageId && m.status === "sent" ? { ...m, status: "delivered" } : m
        )
      }));
      // If this is the last message, update the conversation's lastMessage status too
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId && c.lastMessage?.status === "sent"
            ? { ...c, lastMessage: { ...c.lastMessage, status: "delivered" } }
            : c
        )
      );
    };

    // Bulk delivery (reconnect scenario) — array of { messageId, conversationId }
    const handleMessagesDelivered = ({ deliveries }) => {
      if (!Array.isArray(deliveries)) return;
      const updatedConvIds = new Set();
      setMessages((prev) => {
        const next = { ...prev };
        for (const { messageId, conversationId } of deliveries) {
          const convId = conversationId?.toString();
          if (!convId || !next[convId]) continue;
          const updated = next[convId].map((m) =>
            m.id === messageId && m.status === "sent" ? { ...m, status: "delivered" } : m
          );
          if (updated !== next[convId]) {
            next[convId] = updated;
            updatedConvIds.add(convId);
          }
        }
        return next;
      });
      // Also update conversation-list ticks for the last message
      if (updatedConvIds.size > 0) {
        setConversations((prev) =>
          prev.map((c) =>
            updatedConvIds.has(c.id) && c.lastMessage?.status === "sent"
              ? { ...c, lastMessage: { ...c.lastMessage, status: "delivered" } }
              : c
          )
        );
      }
    };

    const handleMessageSeen = ({ conversationId }) => {
      const convId = conversationId?.toString();
      setMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).map((m) =>
          m.status !== "read" ? { ...m, status: "read" } : m
        )
      }));
      // Update lastMessage status in conversation list so tick turns blue
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId && c.lastMessage
            ? { ...c, lastMessage: { ...c.lastMessage, status: "seen" } }
            : c
        )
      );
    };

    const handleUserTyping = ({ conversationId }) => {
      setTypingIndicators((prev) => ({ ...prev, [conversationId]: true }));
    };

    const handleUserStoppedTyping = ({ conversationId }) => {
      setTypingIndicators((prev) => ({ ...prev, [conversationId]: false }));
    };

    // ── Friend socket events ──────────────────────────────────────────────────
    const handleFriendRequest = (request) => {
      // Optimistic update first, then sync from API to reconcile any race conditions
      setFriendRequests((prev) => {
        if (prev.some((r) => r.id === request.id)) return prev;
        return [request, ...prev];
      });
      loadFriends();
    };

    const handleFriendAccepted = ({ friend }) => {
      // Move from sentRequests to friends
      setSentRequests((prev) => prev.filter((r) => r.userId !== friend?.id));
      setFriends((prev) => {
        if (prev.some((f) => f.id === friend?.id)) return prev;
        return [friend, ...prev];
      });
    };

    const handleMessageReaction = ({ messageId, conversationId, reactions }) => {
      const convId = conversationId?.toString();
      setMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).map((m) =>
          m.id === messageId ? { ...m, reactions } : m
        )
      }));
    };

    const handleMessageEdited = ({ messageId, conversationId, content, editedAt }) => {
      const convId = conversationId?.toString();
      setMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).map((m) =>
          m.id === messageId ? { ...m, text: content, editedAt } : m
        )
      }));
    };

    const handleMessageDeleted = ({ messageId, conversationId, deletedForEveryone }) => {
      const convId = conversationId?.toString();
      if (deletedForEveryone) {
        // Show "deleted" placeholder instead of removing
        setMessages((prev) => ({
          ...prev,
          [convId]: (prev[convId] || []).map((m) =>
            m.id === messageId ? { ...m, deletedForEveryone: true, text: "", mediaUrl: null } : m
          )
        }));
      } else {
        setMessages((prev) => ({
          ...prev,
          [convId]: (prev[convId] || []).filter((m) => m.id !== messageId)
        }));
      }
    };

    // ── Live location handlers ────────────────────────────────────────────────
    const handleLocationUpdated = ({ messageId, lat, lng }) => {
      setMessages((prev) => {
        const next = {};
        for (const [cid, msgs] of Object.entries(prev)) {
          next[cid] = msgs.map((m) =>
            m.id === messageId
              ? { ...m, locationData: { ...m.locationData, lat, lng } }
              : m
          );
        }
        return next;
      });
    };

    const handleLocationStopped = ({ messageId }) => {
      setMessages((prev) => {
        const next = {};
        for (const [cid, msgs] of Object.entries(prev)) {
          next[cid] = msgs.map((m) =>
            m.id === messageId
              ? { ...m, locationData: { ...m.locationData, stopped: true } }
              : m
          );
        }
        return next;
      });
    };

    socket.on("new_message",          handleNewMessage);
    socket.on("message_delivered",    handleMessageDelivered);
    socket.on("messages_delivered",   handleMessagesDelivered);
    socket.on("message_seen",         handleMessageSeen);
    socket.on("user_typing",          handleUserTyping);
    socket.on("user_stopped_typing",  handleUserStoppedTyping);
    socket.on("friend_request",       handleFriendRequest);
    socket.on("friend_accepted",      handleFriendAccepted);
    socket.on("message_reaction",     handleMessageReaction);
    socket.on("message_edited",       handleMessageEdited);
    socket.on("message_deleted",      handleMessageDeleted);
    socket.on("location_updated",     handleLocationUpdated);
    socket.on("location_stopped",     handleLocationStopped);

    return () => {
      socket.off("new_message",         handleNewMessage);
      socket.off("message_delivered",   handleMessageDelivered);
      socket.off("messages_delivered",  handleMessagesDelivered);
      socket.off("message_seen",        handleMessageSeen);
      socket.off("user_typing",         handleUserTyping);
      socket.off("user_stopped_typing", handleUserStoppedTyping);
      socket.off("friend_request",      handleFriendRequest);
      socket.off("friend_accepted",     handleFriendAccepted);
      socket.off("message_reaction",    handleMessageReaction);
      socket.off("message_edited",      handleMessageEdited);
      socket.off("message_deleted",     handleMessageDeleted);
      socket.off("location_updated",    handleLocationUpdated);
      socket.off("location_stopped",    handleLocationStopped);
    };
  }, [socket, loadFriends, currentUser?.id]);

  // Re-join active conversation room when socket reconnects
  useEffect(() => {
    if (!socket || !activeConversationId) return;
    socket.emit("join_conversation", activeConversationId);
  }, [socket, activeConversationId]);

  // After a reconnect, fetch what arrived while offline; mark read only once the chat is visible
  useEffect(() => {
    if (!socket) return;
    const markActiveSeen = () => {
      const id = activeConversationIdRef.current;
      if (id && isObjectId(id) && document.visibilityState === "visible" && getNotifSettings().readReceipts) {
        socket.emit("mark_message_seen", { conversationId: id });
      }
    };
    const onReconnect = () => {
      loadConversations();
      const id = activeConversationIdRef.current;
      if (id && isObjectId(id)) {
        socket.emit("join_conversation", id);
        loadMessages(id);
      }
      markActiveSeen();
    };
    socket.io.on("reconnect", onReconnect);
    document.addEventListener("visibilitychange", markActiveSeen);
    return () => {
      socket.io.off("reconnect", onReconnect);
      document.removeEventListener("visibilitychange", markActiveSeen);
    };
  }, [socket, loadConversations]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load messages for a conversation ─────────────────────────────────────────
  const loadMessages = useCallback(async (conversationId) => {
    if (!conversationId || !isObjectId(conversationId)) return;
    setMessagesLoading(true);
    try {
      const data = await api.get(`/messages/${conversationId}`);
      const mapped = (data.messages || []).map(mapMessage);
      setMessages((prev) => ({ ...prev, [conversationId]: mapped }));
    } catch (err) {
      console.error("[ChatContext] loadMessages:", err.message);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  // ── selectConversation ────────────────────────────────────────────────────────
  const messagesRef = useRef(messages);
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  const selectConversation = useCallback(async (id) => {
    setActiveConversationId(id);
    setActiveConvId(id); // keep shared module in sync
    if (!id) return;

    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
    );

    if (isObjectId(id)) {
      // Opening the chat clears its stacked notification
      navigator.serviceWorker?.ready
        .then((reg) => reg.getNotifications({ tag: `murmur-msg-${id}` }))
        .then((list) => list.forEach((n) => n.close()))
        .catch(() => {});
      socket?.emit("join_conversation", id);
      if (getNotifSettings().readReceipts) {
        socket?.emit("mark_message_seen", { conversationId: id });
      }
      if (!messagesRef.current[id]) {
        await loadMessages(id);
      }
    }
  }, [socket, loadMessages]);

  // ── sendMessage ───────────────────────────────────────────────────────────────
  const sendMessage = useCallback((conversationId, content) => {
    const timeNow = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const tempId  = Date.now();

    const isMedia = content.type && content.type !== "text";

    // Optimistic: add a "sending" placeholder instantly
    const optimistic = {
      id:               `temp_${tempId}`,
      senderId:         currentUser?.id,
      type:             content.type || "text",
      text:             content.text || "",
      mediaUrl:         content.mediaUrl         || null,
      originalFileName: content.originalFileName || null,
      fileName:         content.originalFileName || content.fileName || null,
      fileSize:         content.fileSize         || null,
      mimeType:         content.mimeType         || null,
      voiceDuration:    content.voiceDuration    || null,
      locationData:     content.locationData     || null,
      replyTo:          content.replyTo          || null,
      reactions:        [],
      timestamp:        timeNow,
      date:             "Today",
      status:           "sending"
    };

    setMessages((prev) => ({
      ...prev,
      [conversationId]: [...(prev[conversationId] || []), optimistic]
    }));
    setConversations((prev) =>
      prev.map((c) =>
        c.id !== conversationId ? c : {
          ...c,
          updatedAt:   timeNow,
          updatedAtMs: Date.now(),
          lastMessage: { text: content.type === "location" ? "📍 Location" : content.text || (isMedia ? `📎 ${content.type}` : ""), type: content.type || "text", timestamp: timeNow }
        }
      )
    );

    // Real messages: send via socket (text OR media OR voice)
    if (isObjectId(conversationId) && socket) {
      socket.emit("send_message", {
        conversationId,
        content:          content.text?.trim() || "",
        tempId,
        ...(isMedia && {
          messageType:      content.type,
          mediaUrl:         content.mediaUrl,
          originalFileName: content.originalFileName,
          fileSize:         content.fileSize,
          mimeType:         content.mimeType,
          voiceDuration:    content.voiceDuration ?? undefined,
          locationData:     content.locationData  ?? undefined
        }),
        ...(content.replyTo && { replyTo: content.replyTo })
      });
      return;
    }

    // Fallback for mock conversations (local only)
    const confirmed = { ...optimistic, id: `msg_${tempId}`, status: "delivered" };
    setMessages((prev) => ({
      ...prev,
      [conversationId]: (prev[conversationId] || []).map((m) =>
        m.id === optimistic.id ? confirmed : m
      )
    }));
  }, [socket, currentUser?.id]);

  // ── reactToMessage ───────────────────────────────────────────────────────────
  const reactToMessage = useCallback((conversationId, messageId, emoji) => {
    if (!socket || !isObjectId(messageId)) return;
    // Optimistic update — apply immediately in UI
    const userId = currentUser?.id;
    setMessages((prev) => ({
      ...prev,
      [conversationId]: (prev[conversationId] || []).map((m) => {
        if (m.id !== messageId) return m;
        const existing = (m.reactions || []).findIndex(r => r.userId === userId);
        let next = [...(m.reactions || [])];
        if (existing >= 0 && next[existing].emoji === emoji) {
          next.splice(existing, 1);           // toggle off same emoji
        } else {
          if (existing >= 0) next.splice(existing, 1); // remove old reaction
          next.push({ userId, emoji });
        }
        return { ...m, reactions: next };
      })
    }));
    socket.emit("react_message", { messageId, emoji });
  }, [socket, currentUser?.id]);

  // ── deleteMessage ─────────────────────────────────────────────────────────────
  // deleteForEveryone=true  → soft-delete on server, show placeholder for both users
  // deleteForEveryone=false → local removal only ("delete for me")
  const deleteMessage = useCallback((conversationId, messageId, deleteForEveryone = true) => {
    if (deleteForEveryone) {
      // Optimistic: mark as deleted placeholder
      setMessages((prev) => ({
        ...prev,
        [conversationId]: (prev[conversationId] || []).map((m) =>
          m.id === messageId ? { ...m, deletedForEveryone: true, text: "", mediaUrl: null } : m
        )
      }));
      if (isObjectId(messageId) && socket) {
        socket.emit("delete_message", { messageId, conversationId });
      }
    } else {
      // Delete for me: remove from local state only
      setMessages((prev) => ({
        ...prev,
        [conversationId]: (prev[conversationId] || []).filter((m) => m.id !== messageId)
      }));
      setConversations((prev) =>
        prev.map((c) =>
          c.id !== conversationId ? c : {
            ...c,
            messages: (c.messages || []).filter((m) => m.id !== messageId)
          }
        )
      );
    }
  }, [socket]);

  // ── editMessage ───────────────────────────────────────────────────────────────
  const editMessage = useCallback((conversationId, messageId, newContent) => {
    if (!socket || !isObjectId(messageId)) return;
    const trimmed = newContent?.trim();
    if (!trimmed) return;
    // Optimistic update
    setMessages((prev) => ({
      ...prev,
      [conversationId]: (prev[conversationId] || []).map((m) =>
        m.id === messageId ? { ...m, text: trimmed, editedAt: new Date().toISOString() } : m
      )
    }));
    socket.emit("edit_message", { messageId, content: trimmed });
  }, [socket]);

  // ── clearChat ─────────────────────────────────────────────────────────────────
  const clearChat = useCallback(async (conversationId) => {
    // Persist on server (per-user — other participant is unaffected)
    if (isObjectId(conversationId)) {
      try { await api.post(`/conversations/${conversationId}/clear`); } catch { /* ignore */ }
    }
    // Remove from conversation list and clear messages
    setMessages((prev) => { const next = { ...prev }; delete next[conversationId]; return next; });
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
  }, []);

  // ── togglePin ─────────────────────────────────────────────────────────────────
  const togglePin = useCallback(async (conversationId) => {
    if (!isObjectId(conversationId)) return;

    // Optimistic: flip immediately so UI responds without waiting for API
    const sort = (arr) => [
      ...arr.filter((c) => c.pinned),
      ...arr.filter((c) => !c.pinned)
    ];
    let prevPinned;
    setConversations((prev) => {
      const conv = prev.find((c) => c.id === conversationId);
      prevPinned = conv?.pinned ?? false;
      return sort(prev.map((c) =>
        c.id === conversationId ? { ...c, pinned: !prevPinned } : c
      ));
    });

    try {
      const { pinned } = await api.patch(`/conversations/${conversationId}/pin`, {});
      // Sync with server truth
      setConversations((prev) =>
        sort(prev.map((c) =>
          c.id === conversationId ? { ...c, pinned } : c
        ))
      );
    } catch (err) {
      console.error("[togglePin]", err.message);
      // Revert on failure
      setConversations((prev) =>
        sort(prev.map((c) =>
          c.id === conversationId ? { ...c, pinned: prevPinned } : c
        ))
      );
    }
  }, []);

  // ── typing emitters (called from MessageInput) ────────────────────────────────
  const startTyping = useCallback((conversationId) => {
    if (!socket || !isObjectId(conversationId)) return;
    socket.emit("typing_start", { conversationId });
  }, [socket]);

  const stopTyping = useCallback((conversationId) => {
    if (!socket || !isObjectId(conversationId)) return;
    socket.emit("typing_stop", { conversationId });
  }, [socket]);

  // ── startChatWithUser ─────────────────────────────────────────────────────────
  const startChatWithUser = useCallback(async (user) => {
    // For real registered users (MongoDB ObjectId), use the API
    if (isObjectId(user.id)) {
      try {
        const { conversation } = await api.post("/conversations", { participantId: user.id });
        const mapped = mapConversation(conversation, currentUser?.id);
        if (!mapped) return;

        setConversations((prev) => {
          const exists = prev.find((c) => c.id === mapped.id);
          return exists ? prev : [mapped, ...prev];
        });
        await selectConversation(mapped.id);
        return mapped.id;
      } catch (err) {
        console.error("[ChatContext] startChatWithUser API:", err.message);
        return null;
      }
    }

    // Legacy mock friends: local-only conversation
    const existing = conversations.find((c) => c.participantId === user.id);
    if (existing) {
      selectConversation(existing.id);
      return existing.id;
    } else {
      const newConvId = `conv_${Date.now()}`;
      const timeNow = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const newConv = {
        id:           newConvId,
        participantId: user.id,
        participant:  null,
        pinned:       false,
        unreadCount:  0,
        updatedAt:    timeNow,
        updatedAtMs:  Date.now(),
        messages:     [],
        lastMessage:  null
      };
      setConversations((prev) => [newConv, ...prev]);
      setMessages((prev) => ({
        ...prev,
        [newConvId]: [
          {
            id:        `m_init_${Date.now()}`,
            senderId:  currentUser?.id,
            type:      "text",
            text:      `Hey ${user.displayName.split(" ")[0]}! 👋`,
            timestamp: timeNow,
            date:      "Today",
            status:    "delivered"
          }
        ]
      }));
      setActiveConversationId(newConvId);
      return newConvId;
    }
  }, [conversations, currentUser?.id, selectConversation]);

  // ── Derived values ────────────────────────────────────────────────────────────
  const activeConversation = (() => {
    const conv = conversations.find((c) => c.id === activeConversationId);
    if (!conv) return null;
    return { ...conv, messages: messages[activeConversationId] || [] };
  })();

  const activeParticipant = activeConversation
    ? activeConversation.participant ||
      friends.find((f) => f.id === activeConversation.participantId) ||
      null
    : null;

  // ── Friend system (real API) ──────────────────────────────────────────────────
  const getFriendshipStatus = (userId) => {
    if (!userId || userId === currentUser?.id || userId === "user_me") return "self";
    if (friends.some((f) => f.id === userId)) return "friends";
    if (sentRequests.some((r) => r.userId === userId)) return "sent";
    if (friendRequests.some((r) => r.userId === userId)) return "received";
    return "none";
  };

  const sendFriendRequest = useCallback(async (targetUser) => {
    const id = targetUser?.id || targetUser?._id;
    if (!id) return { success: false, error: "Invalid user" };
    if (!isObjectId(id)) return { success: false, error: "User not on MurMur database" };

    try {
      const { request } = await api.post(`/friends/request/${id}`);
      setSentRequests((prev) => [request, ...prev.filter((r) => r.userId !== id)]);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const cancelFriendRequest = useCallback(async (requestId) => {
    // Optimistic removal
    setSentRequests((prev) => prev.filter((r) => r.id !== requestId));
    try { await api.delete(`/friends/requests/${requestId}`); }
    catch { loadFriends(); } // re-sync on error
  }, [loadFriends]);

  const acceptFriendRequest = useCallback(async (requestId) => {
    try {
      const { friend } = await api.patch(`/friends/requests/${requestId}/accept`);
      setFriendRequests((prev) => prev.filter((r) => r.id !== requestId));
      setFriends((prev) => [friend, ...prev.filter((f) => f.id !== friend.id)]);
      return { success: true, friend };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const rejectFriendRequest = useCallback(async (requestId) => {
    setFriendRequests((prev) => prev.filter((r) => r.id !== requestId));
    try { await api.patch(`/friends/requests/${requestId}/reject`); }
    catch { loadFriends(); }
  }, [loadFriends]);

  const removeFriend = useCallback(async (friendId) => {
    setFriends((prev) => prev.filter((f) => f.id !== friendId));
    try { await api.delete(`/friends/${friendId}`); }
    catch { loadFriends(); }
  }, [loadFriends]);

  const updateProfile = (updatedFields) => {
    setCurrentUser((prev) => ({ ...prev, ...updatedFields }));
  };

  const updateChatCustomization = (newConfig) => {
    setChatCustomization((prev) => ({ ...prev, ...newConfig }));
  };

  const resetChatCustomization = () => {
    setChatCustomization({ bubbleColor: defaultBubbleColor, wallpaperId: "none", customWallpaperUrl: "" });
  };

  // ── Live location ─────────────────────────────────────────────────────────────
  const liveLocRef = useRef({ watchId: null, timer: null, messageId: null, conversationId: null, lastEmit: 0 });

  const startLiveLocationTracking = useCallback((messageId, conversationId, durationSecs) => {
    if (!socket || !navigator.geolocation) return;
    const ref = liveLocRef.current;
    // Clear any previous watch
    if (ref.watchId != null) navigator.geolocation.clearWatch(ref.watchId);
    if (ref.timer)           clearTimeout(ref.timer);
    ref.messageId      = messageId;
    ref.conversationId = conversationId;

    ref.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - ref.lastEmit < 5000) return; // throttle to 1 update per 5s
        ref.lastEmit = now;
        socket.emit("location_update", {
          messageId:      ref.messageId,
          conversationId: ref.conversationId,
          lat:            pos.coords.latitude,
          lng:            pos.coords.longitude
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    // Auto-stop after duration
    if (durationSecs > 0) {
      ref.timer = setTimeout(() => {
        stopLiveLocationTracking(messageId, conversationId);
      }, durationSecs * 1000);
    }
  }, [socket]);

  const stopLiveLocationTracking = useCallback((messageId, conversationId) => {
    const ref = liveLocRef.current;
    if (ref.watchId != null) {
      navigator.geolocation.clearWatch(ref.watchId);
      ref.watchId = null;
    }
    if (ref.timer) { clearTimeout(ref.timer); ref.timer = null; }
    if (socket) {
      socket.emit("location_stop", { messageId, conversationId });
    }
  }, [socket]);

  return (
    <ChatContext.Provider
      value={{
        // User
        currentUser,
        updateProfile,

        // Conversations
        conversations,
        activeConversationId,
        activeConversation,
        activeParticipant,
        conversationsLoading,
        messagesLoading,
        selectConversation,

        // Messaging
        messages,
        sendMessage,
        deleteMessage,
        editMessage,
        reactToMessage,
        clearChat,
        togglePin,
        typingIndicators,
        startTyping,
        stopTyping,
        replyingTo,
        setReplyingTo,
        clearReplyingTo,

        // Start chat
        startChatWithUser,

        // Friend system
        friends,
        friendRequests,
        sentRequests,
        friendsLoading,
        loadFriends,
        getFriendshipStatus,
        sendFriendRequest,
        cancelFriendRequest,
        acceptFriendRequest,
        rejectFriendRequest,
        removeFriend,

        // Live location
        startLiveLocationTracking,
        stopLiveLocationTracking,

        // Theme
        chatCustomization,
        updateChatCustomization,
        resetChatCustomization
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
};
