// server/routes/callRoutes.js
import { Router } from "express";
import protect from "../middleware/auth.js";
import Call from "../models/Call.js";

const router = Router();

// GET /api/calls/ice-config
// Returns ICE server config (STUN always; TURN only if env vars present).
// Keeps TURN credentials server-side — never bundled into the frontend.
router.get("/ice-config", protect, (req, res) => {
  const iceServers = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ];

  if (process.env.TURN_URL && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
    iceServers.push({
      urls:       process.env.TURN_URL,
      username:   process.env.TURN_USERNAME,
      credential: process.env.TURN_CREDENTIAL
    });
  }

  res.json({ success: true, iceServers });
});

// GET /api/calls/history?limit=20&before=<ISO date>
router.get("/history", protect, async (req, res, next) => {
  try {
    const userId = req.userId;
    const limit  = Math.min(parseInt(req.query.limit) || 20, 100);
    const before = req.query.before ? new Date(req.query.before) : new Date();

    const calls = await Call.find({
      $or: [{ caller: userId }, { recipient: userId }],
      createdAt: { $lt: before }
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("caller",    "displayName username profilePicture")
      .populate("recipient", "displayName username profilePicture")
      .lean();

    res.json({ success: true, calls });
  } catch (err) {
    next(err);
  }
});

export default router;
