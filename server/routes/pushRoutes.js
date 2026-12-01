// server/routes/pushRoutes.js
import { Router } from "express";
import protect from "../middleware/auth.js";
import User from "../models/User.js";

const router = Router();

// GET /api/push/vapid-public-key — client needs this to subscribe
router.get("/vapid-public-key", (req, res) => {
  res.json({ success: true, publicKey: process.env.VAPID_PUBLIC_KEY || null });
});

// POST /api/push/subscribe
router.post("/subscribe", protect, async (req, res) => {
  try {
    const { endpoint, keys } = req.body;
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ success: false, message: "Invalid subscription object" });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ success: false });

    // A device belongs to one account at a time: whoever subscribes it last
    await User.updateMany(
      { _id: { $ne: req.userId }, "pushSubscriptions.endpoint": endpoint },
      { $pull: { pushSubscriptions: { endpoint } } }
    );

    // Replace existing subscription for this endpoint (re-subscribe idempotently)
    user.pushSubscriptions = [
      ...user.pushSubscriptions.filter((s) => s.endpoint !== endpoint),
      { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }
    ];
    await user.save();

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/push/unsubscribe
router.delete("/unsubscribe", protect, async (req, res) => {
  try {
    const { endpoint } = req.body;
    if (!endpoint) return res.status(400).json({ success: false });

    await User.findByIdAndUpdate(req.userId, {
      $pull: { pushSubscriptions: { endpoint } }
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
