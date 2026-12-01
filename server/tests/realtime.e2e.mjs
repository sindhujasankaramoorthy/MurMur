// End-to-end test of the real server: REST + Socket.IO + Web Push, several users and devices.
// Uses an in-memory MongoDB and a local HTTPS push endpoint; never touches production data.
// Run: npm run test:e2e   (optional: E2E_REPORT=path.json to write results)
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { spawn } from "child_process";
import { io as ioc } from "socket.io-client";
import https from "https";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import Call from "../models/Call.js";
import FriendRequest from "../models/FriendRequest.js";

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 5055;
const PUSH_PORT = 5056;
const BASE = `http://localhost:${PORT}`;
const JWT_SECRET = "e2e-secret-" + crypto.randomBytes(8).toString("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Results ──────────────────────────────────────────────────────────────────
const results = [];
const check = (feature, scenario, expected, actual, pass) => {
  results.push({ feature, scenario, expected, actual: String(actual), pass: !!pass });
  console.log(`${pass ? "PASS" : "FAIL"}  [${feature}] ${scenario}${pass ? "" : `  -> got: ${actual}`}`);
};

// ── Local push service (records what web-push delivers) ──────────────────────
const pushes = [];
const tlsDir = process.env.E2E_TLS_DIR;
const pushServer = https.createServer(
  { key: fs.readFileSync(path.join(tlsDir, "key.pem")), cert: fs.readFileSync(path.join(tlsDir, "cert.pem")) },
  (req, res) => {
    let size = 0;
    req.on("data", (c) => (size += c.length));
    req.on("end", () => {
      pushes.push({ path: req.url, ttl: req.headers.ttl, urgency: req.headers.urgency, size, at: Date.now() });
      res.writeHead(201); res.end();
    });
  }
);
const pushesTo = (who, since = 0) => pushes.filter((p) => p.path === `/push/${who}` && p.at >= since);
const makeSubscription = (who) => {
  const ecdh = crypto.createECDH("prime256v1"); ecdh.generateKeys();
  return {
    endpoint: `https://localhost:${PUSH_PORT}/push/${who}`,
    keys: { p256dh: ecdh.getPublicKey().toString("base64url"), auth: crypto.randomBytes(16).toString("base64url") }
  };
};

// ── Server process ───────────────────────────────────────────────────────────
let serverProc = null;
const serverLog = [];
const startServer = async (mongoUri) => {
  serverProc = spawn(process.execPath, ["server.js"], {
    cwd: SERVER_DIR,
    env: {
      ...process.env,
      PORT: String(PORT), MONGO_URI: mongoUri, JWT_SECRET, NODE_ENV: "development",
      CLIENT_URL: "http://localhost:5173", NODE_TLS_REJECT_UNAUTHORIZED: "0",
      TURN_URL: "", TURN_USERNAME: "", TURN_CREDENTIAL: ""
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  serverProc.stdout.on("data", (d) => serverLog.push(d.toString()));
  serverProc.stderr.on("data", (d) => serverLog.push(d.toString()));
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${BASE}/api/health`)).ok) return; } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error("server did not start:\n" + serverLog.join(""));
};
const stopServer = () => new Promise((r) => { serverProc.once("exit", r); serverProc.kill(); });

// ── Helpers ──────────────────────────────────────────────────────────────────
const api = async (method, p, token, body) => {
  const res = await fetch(`${BASE}/api${p}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

const sockets = [];
// Mirrors the real client: acks message delivery (ChatContext) and call delivery (CallContext).
const connect = (token, { ackMessages = true, ackCalls = true, myId } = {}) => new Promise((resolve, reject) => {
  const s = ioc(BASE, { auth: { token }, transports: ["websocket"], reconnection: false, forceNew: true });
  s.events = [];
  s.onAny((ev, ...args) => s.events.push({ ev, data: args[0], at: Date.now() }));
  s.on("call_incoming", (_d, ack) => { if (ackCalls && typeof ack === "function") ack(); });
  s.on("new_message", (m) => {
    const sender = (m.sender?._id || m.sender)?.toString();
    if (ackMessages && sender !== myId) s.emit("message_delivery_ack", { messageId: m._id, conversationId: m.conversationId });
  });
  s.once("connect", () => { sockets.push(s); resolve(s); });
  s.once("connect_error", (e) => reject(e));
});
const tryConnect = (token) => connect(token).then(() => "connected", (e) => `rejected: ${e.message}`);
const count = (s, ev, pred = () => true, since = 0) => s.events.filter((e) => e.ev === ev && e.at >= since && pred(e.data)).length;
const waitFor = async (s, ev, pred = () => true, timeout = 3000, since = 0) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const hit = s.events.find((e) => e.ev === ev && e.at >= since && pred(e.data));
    if (hit) return hit.data;
    await sleep(25);
  }
  return null;
};
const close = async (s) => { s.disconnect(); await sleep(150); };

const makeUser = async (name) => {
  await User.create({
    displayName: name, username: name.toLowerCase(), email: `${name.toLowerCase()}@e2e.test`,
    password: "password123", onboardingCompleted: true
  });
  const { body } = await api("POST", "/auth/login", null, { identifier: `${name.toLowerCase()}@e2e.test`, password: "password123" });
  return { name, token: body.token, id: body.user?._id?.toString() };
};

// ── Run ──────────────────────────────────────────────────────────────────────
const main = async () => {
  await new Promise((r) => pushServer.listen(PUSH_PORT, r));
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri("murmur_e2e");
  await mongoose.connect(uri);
  await startServer(uri);

  const A = await makeUser("Alice");
  const B = await makeUser("Bob");
  const C = await makeUser("Carol");
  await User.updateOne({ _id: B.id }, { pushSubscriptions: [makeSubscription("bob")] });

  // ── Authentication & protected routes ──────────────────────────────────────
  check("Security", "Socket without token", "rejected", await tryConnect(undefined), (await tryConnect(undefined)).startsWith("rejected"));
  const forged = jwt.sign({ id: A.id }, "wrong-secret");
  const forgedRes = await tryConnect(forged);
  check("Security", "Socket with forged JWT", "rejected", forgedRes, forgedRes.startsWith("rejected"));
  const noAuth = await api("GET", "/conversations");
  check("Security", "REST protected route without token", "401", noAuth.status, noAuth.status === 401);
  const me = await api("GET", "/auth/me", A.token);
  check("Security", "REST /auth/me with valid token", "200, no password field", `${me.status} password=${"password" in (me.body.user || {})}`, me.status === 200 && !("password" in (me.body.user || {})));

  // ── Presence: login alone must not mark a user online ──────────────────────
  const aDoc0 = await User.findById(A.id).lean();
  check("Online status", "Logging in without opening a socket", "isOnline=false", `isOnline=${aDoc0.isOnline}`, aDoc0.isOnline === false);

  // ── QR friend connect ───────────────────────────────────────────────────────
  const aCode = await api("GET", "/qr/my-code", A.token);
  check("QR", "Generate QR token", "32-char hex token", aCode.body.token, /^[a-f0-9]{32}$/.test(aCode.body.token || ""));
  const look1 = await api("GET", `/qr/lookup/${aCode.body.token}`, B.token);
  check("QR", "Scan identifies correct user without private fields",
    "Alice, status none, no email", `${look1.body.user?.displayName} ${look1.body.friendshipStatus} email=${"email" in (look1.body.user || {})}`,
    look1.body.user?.id === A.id && look1.body.friendshipStatus === "none" && !("email" in (look1.body.user || {})));
  const bad = await api("GET", "/qr/lookup/not-a-token", B.token);
  check("QR", "Invalid QR content", "400", bad.status, bad.status === 400);
  const unknown = await api("GET", `/qr/lookup/${crypto.randomBytes(16).toString("hex")}`, B.token);
  check("QR", "Unknown QR token", "404", unknown.status, unknown.status === 404);
  const regen = await api("POST", "/qr/regenerate", A.token, {});
  const oldLook = await api("GET", `/qr/lookup/${aCode.body.token}`, B.token);
  const newLook = await api("GET", `/qr/lookup/${regen.body.token}`, B.token);
  check("QR", "Regenerated QR invalidates the old code", "old 404, new 200", `old ${oldLook.status}, new ${newLook.status}`, oldLook.status === 404 && newLook.status === 200);
  const selfLook = await api("GET", `/qr/lookup/${regen.body.token}`, A.token);
  check("QR", "Scanning your own code", "self", selfLook.body.friendshipStatus, selfLook.body.friendshipStatus === "self");

  const bSock0 = await connect(B.token, { myId: B.id });
  const req1 = await api("POST", `/friends/request/${A.id}`, B.token);
  check("QR", "Send friend request after scan", "201", req1.status, req1.status === 201);
  const rescan = await api("GET", `/qr/lookup/${regen.body.token}`, B.token);
  const dup = await api("POST", `/friends/request/${A.id}`, B.token);
  check("QR", "Duplicate scan + request", "status sent, second request 409", `${rescan.body.friendshipStatus}, ${dup.status}`, rescan.body.friendshipStatus === "sent" && dup.status === 409);
  const bCode = await api("GET", "/qr/my-code", B.token);
  const reverse = await api("GET", `/qr/lookup/${bCode.body.token}`, A.token);
  check("QR", "Recipient scans the requester", "received + requestId", `${reverse.body.friendshipStatus} ${!!reverse.body.requestId}`, reverse.body.friendshipStatus === "received" && !!reverse.body.requestId);
  const acc = await api("PATCH", `/friends/requests/${reverse.body.requestId}/accept`, A.token);
  const accEv = await waitFor(bSock0, "friend_accepted");
  const afterAcc = await api("GET", `/qr/lookup/${regen.body.token}`, B.token);
  check("QR", "Accept request: requester notified in real time, status friends", "200, friend_accepted, friends",
    `${acc.status}, ${accEv ? "friend_accepted" : "no event"}, ${afterAcc.body.friendshipStatus}`,
    acc.status === 200 && accEv && afterAcc.body.friendshipStatus === "friends");
  const reaccept = await api("PATCH", `/friends/requests/${reverse.body.requestId}/accept`, A.token);
  check("QR", "Accepting an already-used request", "404", reaccept.status, reaccept.status === 404);
  await close(bSock0);

  // Rate limit is per user: one user hammering lookups must not lock out others
  let last = 0;
  for (let i = 0; i < 16; i++) last = (await api("GET", `/qr/lookup/${regen.body.token}`, C.token)).status;
  const other = await api("GET", `/qr/lookup/${bCode.body.token}`, A.token);
  check("QR", "Lookup rate limit applies per user", "Carol 429, Alice still 200", `Carol ${last}, Alice ${other.status}`, last === 429 && other.status === 200);

  // B–C are friends too (needed for busy-call test); C and A are strangers
  await FriendRequest.create({ sender: C.id, receiver: B.id, status: "accepted" });

  // ── Presence ───────────────────────────────────────────────────────────────
  const a1 = await connect(A.token, { myId: A.id });
  const c1 = await connect(C.token, { myId: C.id });
  const b1 = await connect(B.token, { myId: B.id });
  const list = await waitFor(b1, "online_users");
  check("Online status", "Newly connected user learns which friends are already online",
    "online_users contains Alice", list ? JSON.stringify(list) : "no online_users event", Array.isArray(list) && list.includes(A.id));
  const sawB = await waitFor(a1, "user_online", (id) => id === B.id);
  check("Online status", "Friend sees user come online", "user_online(Bob) at Alice", sawB ? "received" : "not received", !!sawB);
  await sleep(300);
  check("Security", "Presence is not broadcast to non-friends", "Carol gets no presence for Alice", `Carol received ${count(c1, "user_online", (id) => id === A.id)} for Alice`, count(c1, "user_online", (id) => id === A.id) === 0);

  const b2 = await connect(B.token, { myId: B.id });
  const t0 = Date.now();
  await close(b2);
  await sleep(400);
  check("Online status", "Closing one of two devices keeps user online", "no user_offline", `${count(a1, "user_offline", (id) => id === B.id, t0)} events`, count(a1, "user_offline", (id) => id === B.id, t0) === 0);

  // Conversation A–B
  const conv = await api("POST", "/conversations", A.token, { participantId: B.id });
  const convId = conv.body.conversation?._id;
  check("Messaging", "Friends can open a conversation", "200 + id", `${conv.status} ${convId}`, conv.status === 200 && !!convId);
  const cConv = await api("POST", "/conversations", C.token, { participantId: A.id });
  check("Security", "Non-friends cannot open a conversation", "403", cConv.status, cConv.status === 403);

  // ── Ticks: recipient online, chat open on both sides ───────────────────────
  a1.emit("join_conversation", convId); b1.emit("join_conversation", convId);
  await sleep(200);
  let since = Date.now();
  a1.emit("send_message", { conversationId: convId, content: "hello bob", tempId: 1 });
  const echo = await waitFor(a1, "new_message", (m) => m.tempId === 1, 3000, since);
  check("Ticks", "Single grey tick: server accepted message", "echo with status sent + tempId", echo ? `status ${echo.status}` : "no echo", echo?.status === "sent");
  const delivered = await waitFor(a1, "message_delivered", (d) => d.messageId === echo?._id, 3000, since);
  check("Ticks", "Double grey ticks after recipient device acknowledges", "message_delivered", delivered ? "received" : "not received", !!delivered);
  await sleep(300);
  check("Ticks", "Recipient receives each message exactly once", "1", count(b1, "new_message", (m) => m._id === echo?._id), count(b1, "new_message", (m) => m._id === echo?._id) === 1);
  check("Ticks", "Sender receives its own echo exactly once", "1", count(a1, "new_message", (m) => m._id === echo?._id), count(a1, "new_message", (m) => m._id === echo?._id) === 1);
  const notif = await waitFor(b1, "notification", (n) => n.type === "new_message", 2000, since);
  check("Notifications", "In-app notification carries sender name", "sender.displayName = Alice", notif?.sender?.displayName, notif?.sender?.displayName === "Alice");
  check("Notifications", "No push sent when the device received the message", "0 pushes", pushesTo("bob", since).length, pushesTo("bob", since).length === 0);

  since = Date.now();
  b1.emit("mark_message_seen", { conversationId: convId });
  const seen = await waitFor(a1, "message_seen", (d) => d.conversationId === convId, 3000, since);
  const msgs = await api("GET", `/messages/${convId}`, A.token);
  const persisted = msgs.body.messages?.find((m) => m._id === echo?._id)?.status;
  check("Ticks", "Blue ticks when recipient reads; persists after refresh", "message_seen + REST status seen", `${seen ? "event" : "no event"}, REST ${persisted}`, !!seen && persisted === "seen");

  // ── Ticks: recipient connected but app frozen in background (no ack) ────────
  await close(b1);
  const frozen = await connect(B.token, { ackMessages: false, myId: B.id });
  since = Date.now();
  a1.emit("send_message", { conversationId: convId, content: "are you there?", tempId: 2 });
  const echo2 = await waitFor(a1, "new_message", (m) => m.tempId === 2, 3000, since);
  await sleep(5500);
  const st2 = (await Message.findById(echo2?._id).lean())?.status;
  check("Ticks", "Backgrounded/frozen device never acks: stays single tick", "status sent, no message_delivered", `status ${st2}, delivered events ${count(a1, "message_delivered", (d) => d.messageId === echo2?._id, since)}`,
    st2 === "sent" && count(a1, "message_delivered", (d) => d.messageId === echo2?._id, since) === 0);
  check("Notifications", "Push sent when device does not acknowledge (backgrounded app)", ">=1 push to Bob", pushesTo("bob", since).length, pushesTo("bob", since).length >= 1);
  await close(frozen);

  // ── Ticks: recipient fully offline, then reconnects ─────────────────────────
  since = Date.now();
  a1.emit("send_message", { conversationId: convId, content: "offline msg", tempId: 3 });
  const echo3 = await waitFor(a1, "new_message", (m) => m.tempId === 3, 3000, since);
  await sleep(600);
  check("Notifications", "Push sent immediately when recipient offline", ">=1 push", pushesTo("bob", since).length, pushesTo("bob", since).length >= 1);
  const pushCountOffline = pushesTo("bob", since).length;
  await sleep(5000);
  check("Notifications", "No duplicate push for the same message", "1 push", pushesTo("bob", since).length, pushesTo("bob", since).length === pushCountOffline && pushCountOffline === 1);
  since = Date.now();
  const b3 = await connect(B.token, { myId: B.id });
  const bulk = await waitFor(a1, "messages_delivered", (d) => d.deliveries?.some((x) => x.messageId === echo3?._id), 3000, since);
  check("Ticks", "Offline messages turn double-grey when recipient reconnects", "messages_delivered", bulk ? "received" : "not received", !!bulk);

  // Multi-device sender sync
  const a2 = await connect(A.token, { myId: A.id });
  since = Date.now();
  a1.emit("send_message", { conversationId: convId, content: "from device 1", tempId: 4 });
  const onA2 = await waitFor(a2, "new_message", (m) => m.tempId === 4, 3000, since);
  check("Ticks", "Sender's other device gets the sent message", "1 copy on second device", count(a2, "new_message", (m) => m.tempId === 4, since), !!onA2 && count(a2, "new_message", (m) => m.tempId === 4, since) === 1);
  await close(a2);

  // ── Security: outsiders cannot touch the A–B conversation ───────────────────
  since = Date.now();
  c1.emit("join_conversation", convId);
  const joinErr = await waitFor(c1, "error", () => true, 2000, since);
  check("Security", "Non-participant join_conversation", "error", joinErr ? joinErr.message : "no error", !!joinErr);
  const before = await Message.countDocuments({ conversationId: convId });
  c1.emit("send_message", { conversationId: convId, content: "intrusion", tempId: 9 });
  await sleep(600);
  check("Security", "Non-participant send_message", "no message stored", `${(await Message.countDocuments({ conversationId: convId })) - before} new`, (await Message.countDocuments({ conversationId: convId })) === before);
  const lastMsg = await Message.findOne({ conversationId: convId }).sort({ createdAt: -1 });
  c1.emit("delete_message", { messageId: lastMsg._id.toString() });
  c1.emit("edit_message", { messageId: lastMsg._id.toString(), content: "hacked" });
  await sleep(500);
  const after = await Message.findById(lastMsg._id).lean();
  check("Security", "Non-sender edit/delete", "unchanged", `${after.content} deleted=${after.deletedForEveryone}`, after.content === lastMsg.content && !after.deletedForEveryone);
  const foreign = await api("GET", `/messages/${convId}`, C.token);
  check("Security", "Non-participant reads messages over REST", "403", foreign.status, foreign.status === 403);

  // Per-user clear chat
  const clr = await api("POST", `/conversations/${convId}/clear`, A.token, {});
  const aMsgs = await api("GET", `/messages/${convId}`, A.token);
  const bMsgs = await api("GET", `/messages/${convId}`, B.token);
  check("Privacy", "Clear chat affects only the user who cleared it", "Alice 0, Bob >0", `${clr.status}: Alice ${aMsgs.body.messages?.length}, Bob ${bMsgs.body.messages?.length}`, aMsgs.body.messages?.length === 0 && bMsgs.body.messages?.length > 0);
  since = Date.now();
  b3.emit("send_message", { conversationId: convId, content: "after clear", tempId: 5 });
  await waitFor(a1, "new_message", (m) => m.tempId === 5, 3000, since);
  const listAfter = await api("GET", "/conversations", A.token);
  const msgsAfter = await api("GET", `/messages/${convId}`, A.token);
  check("Privacy", "New message after clearing brings the chat back with only new messages", "conversation listed, 1 message",
    `listed=${listAfter.body.conversations?.some((c) => c._id === convId)}, messages=${msgsAfter.body.messages?.length}`,
    listAfter.body.conversations?.some((c) => c._id === convId) && msgsAfter.body.messages?.length === 1);

  // ── Calls ──────────────────────────────────────────────────────────────────
  since = Date.now();
  c1.emit("call_initiate", { recipientId: A.id, type: "voice" });
  const strangerErr = await waitFor(c1, "call_error", () => true, 2000, since);
  check("Calls", "Calling a non-friend", "call_error", strangerErr?.message || "none", !!strangerErr);

  since = Date.now();
  a1.emit("call_initiate", { recipientId: B.id, type: "video" });
  const calling = await waitFor(a1, "call_calling", () => true, 3000, since);
  const incoming = await waitFor(b3, "call_incoming", () => true, 3000, since);
  const ringing = await waitFor(a1, "call_ringing", () => true, 3000, since);
  check("Calls", "Outgoing call reaches recipient and caller sees Ringing", "calling -> incoming(Alice) -> ringing",
    `${!!calling} ${incoming?.callerName} ${!!ringing}`, calling && incoming?.callerName === "Alice" && ringing);
  const callId = incoming?.callId;

  since = Date.now();
  c1.emit("call_initiate", { recipientId: B.id, type: "voice" });
  const busy = await waitFor(c1, "call_busy", () => true, 2000, since);
  check("Calls", "Calling someone already in a call", "call_busy", busy ? "busy" : "none", !!busy);

  b3.emit("call_accept", { callId });
  const accepted = await waitFor(a1, "call_accepted", (d) => d.callId === callId, 3000, since);
  a1.emit("call_offer", { callId, sdp: { type: "offer", sdp: "v=0 test" } });
  const offer = await waitFor(b3, "call_offer", (d) => d.callId === callId, 3000, since);
  b3.emit("call_answer", { callId, sdp: { type: "answer", sdp: "v=0 test" } });
  const answer = await waitFor(a1, "call_answer", (d) => d.callId === callId, 3000, since);
  a1.emit("call_ice_candidate", { callId, candidate: { candidate: "a" } });
  b3.emit("call_ice_candidate", { callId, candidate: { candidate: "b" } });
  const iceB = await waitFor(b3, "call_ice_candidate", (d) => d.candidate?.candidate === "a", 3000, since);
  const iceA = await waitFor(a1, "call_ice_candidate", (d) => d.candidate?.candidate === "b", 3000, since);
  check("Calls", "Accept + SDP offer/answer + ICE relay", "all relayed", `${!!accepted} ${!!offer} ${!!answer} ${!!iceA} ${!!iceB}`, accepted && offer && answer && iceA && iceB);
  const cOfferSince = Date.now();
  c1.emit("call_offer", { callId, sdp: { type: "offer", sdp: "evil" } });
  c1.emit("call_ice_candidate", { callId, candidate: { candidate: "evil" } });
  await sleep(500);
  check("Security", "Outsider injects call signaling", "nothing relayed", `${count(b3, "call_offer", () => true, cOfferSince) + count(b3, "call_ice_candidate", () => true, cOfferSince)} events`,
    count(b3, "call_offer", () => true, cOfferSince) + count(b3, "call_ice_candidate", () => true, cOfferSince) === 0);

  // Brief network blip on the recipient must not kill the call
  const blipSince = Date.now();
  await close(b3);
  const b4 = await connect(B.token, { myId: B.id });
  await sleep(1500);
  check("Calls", "Recipient socket drops and reconnects within seconds", "call keeps going", `${count(a1, "call_ended", () => true, blipSince)} call_ended`, count(a1, "call_ended", () => true, blipSince) === 0);

  await sleep(1000);
  since = Date.now();
  a1.emit("call_end", { callId });
  const endA = await waitFor(a1, "call_ended", (d) => d.callId === callId, 3000, since);
  const endB = await waitFor(b4, "call_ended", (d) => d.callId === callId, 3000, since);
  await sleep(500);
  const rec = await Call.findOne({ callId }).lean();
  check("Calls", "End call: both sides notified, history saved", "both call_ended, completed, duration>0",
    `${!!endA} ${!!endB} ${rec?.status} ${rec?.duration}s`, endA && endB && rec?.status === "completed" && rec.duration > 0);
  const callMsgCopies = count(a1, "new_message", (m) => m.messageType === "call" && m.callData?.callId === callId, since);
  check("Calls", "Call summary message delivered once", "1", callMsgCopies, callMsgCopies === 1);

  // Decline
  since = Date.now();
  a1.emit("call_initiate", { recipientId: B.id, type: "voice" });
  const inc2 = await waitFor(b4, "call_incoming", () => true, 3000, since);
  b4.emit("call_decline", { callId: inc2?.callId });
  const declined = await waitFor(a1, "call_declined", () => true, 3000, since);
  await sleep(800);
  const missedForDecline = await Notification.countDocuments({ recipient: B.id, type: "missed_call", createdAt: { $gte: new Date(since) } });
  check("Calls", "Decline: caller told; decliner gets no 'missed call' alert", "call_declined, 0 missed_call notifications",
    `${!!declined}, ${missedForDecline}`, declined && missedForDecline === 0);

  // Multi-device recipient
  const b5 = await connect(B.token, { myId: B.id });
  since = Date.now();
  a1.emit("call_initiate", { recipientId: B.id, type: "voice" });
  const r1 = await waitFor(b4, "call_incoming", () => true, 3000, since);
  const r2 = await waitFor(b5, "call_incoming", () => true, 3000, since);
  check("Calls", "Recipient with two devices: both ring", "both call_incoming", `${!!r1} ${!!r2}`, r1 && r2);
  b4.emit("call_accept", { callId: r1?.callId || r2?.callId });
  const stopOther = await waitFor(b5, "call_cancelled", () => true, 3000, since);
  await waitFor(a1, "call_accepted", () => true, 3000, since);
  const mdSince = Date.now();
  a1.emit("call_offer", { callId: r1?.callId || r2?.callId, sdp: { type: "offer", sdp: "v=0" } });
  await sleep(500);
  check("Calls", "Answered on one device: other stops ringing and gets no media signaling", "call_cancelled on 2nd, offer only to 1st",
    `cancelled=${!!stopOther}, offers 1st=${count(b4, "call_offer", () => true, mdSince)} 2nd=${count(b5, "call_offer", () => true, mdSince)}`,
    stopOther && count(b4, "call_offer", () => true, mdSince) === 1 && count(b5, "call_offer", () => true, mdSince) === 0);
  a1.emit("call_end", { callId: r1?.callId || r2?.callId });
  await sleep(500);
  await close(b5);

  // Multi-device caller
  const a3 = await connect(A.token, { myId: A.id });
  since = Date.now();
  a1.emit("call_initiate", { recipientId: B.id, type: "voice" });
  const inc3 = await waitFor(b4, "call_incoming", () => true, 3000, since);
  b4.emit("call_accept", { callId: inc3?.callId });
  await waitFor(a1, "call_accepted", () => true, 3000, since);
  await sleep(300);
  check("Calls", "Caller with two devices: only the calling device starts media", "call_accepted only on calling device",
    `1st=${count(a1, "call_accepted", () => true, since)} 2nd=${count(a3, "call_accepted", () => true, since)}`,
    count(a1, "call_accepted", () => true, since) === 1 && count(a3, "call_accepted", () => true, since) === 0);
  a1.emit("call_end", { callId: inc3?.callId });
  await sleep(500);
  await close(a3);

  // Recipient offline: push, then app opened from the notification
  await close(b4);
  since = Date.now();
  a1.emit("call_initiate", { recipientId: B.id, type: "video" });
  await sleep(1000);
  check("Notifications", "Incoming-call push when recipient offline", ">=1 push", pushesTo("bob", since).length, pushesTo("bob", since).length >= 1);
  const b6 = await connect(B.token, { myId: B.id });
  const late = await waitFor(b6, "call_incoming", () => true, 3000, since);
  check("Calls", "Opening the app from the call notification shows the ringing call", "call_incoming after reconnect", late ? `from ${late.callerName}` : "not received", !!late);
  if (late) b6.emit("call_decline", { callId: late.callId }); else a1.emit("call_cancel", {});
  await sleep(500);

  // Missed call: nobody answers
  since = Date.now();
  a1.emit("call_initiate", { recipientId: B.id, type: "voice" });
  await waitFor(b6, "call_incoming", () => true, 3000, since);
  const to = await waitFor(a1, "call_timeout", () => true, 36000, since);
  const cancelled = await waitFor(b6, "call_cancelled", () => true, 2000, since);
  const missedN = await waitFor(b6, "notification", (n) => n.type === "missed_call", 2000, since);
  check("Calls", "Unanswered call times out as missed", "caller call_timeout, recipient ringing stops + missed-call notification",
    `${!!to} ${!!cancelled} ${missedN?.message}`, to && cancelled && missedN);

  // ── Server restart must not leave anyone "online" ─────────────────────────
  await stopServer();
  await startServer(uri);
  await sleep(500);
  const stale = await User.countDocuments({ isOnline: true });
  check("Online status", "After a server restart no one is shown online until they reconnect", "0 users online", `${stale} online`, stale === 0);
  const back = await connect(A.token, { myId: A.id });
  await sleep(300);
  const aDoc = await User.findById(A.id).lean();
  check("Online status", "Reconnecting after restart marks user online", "isOnline=true", aDoc.isOnline, aDoc.isOnline === true);
  await close(back);
  await sleep(300);
  const aOff = await User.findById(A.id).lean();
  check("Online status", "Disconnect sets offline + last seen", "isOnline=false, lastSeenAt set", `${aOff.isOnline} ${aOff.lastSeenAt}`, aOff.isOnline === false && !!aOff.lastSeenAt);

  // ── Error log ──────────────────────────────────────────────────────────────
  const errors = serverLog.join("").split("\n").filter((l) => /error/i.test(l) && !/\[DB\]/.test(l));
  check("Reliability", "Server error log during the whole run", "no errors", errors.length ? errors.slice(0, 3).join(" | ") : "none", errors.length === 0);

  for (const s of sockets) s.disconnect();
  await stopServer();
  await mongoose.disconnect();
  await mongo.stop();
  pushServer.close();

  const passed = results.filter((r) => r.pass).length;
  console.log(`\n${passed}/${results.length} passed`);
  if (process.env.E2E_REPORT) fs.writeFileSync(process.env.E2E_REPORT, JSON.stringify(results, null, 2));
  process.exit(passed === results.length ? 0 : 1);
};

main().catch(async (e) => {
  console.error(e);
  try { serverProc?.kill(); } catch { /* ignore */ }
  process.exit(2);
});
