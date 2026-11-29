// server/routes/friendRoutes.js
import { Router } from "express";
import {
  sendRequest,
  getReceivedRequests,
  getSentRequests,
  getPendingCount,
  acceptRequest,
  rejectRequest,
  cancelRequest,
  getFriends,
  removeFriend
} from "../controllers/friendController.js";
import protect from "../middleware/auth.js";

const router = Router();

// All routes require authentication
router.use(protect);

// ── Friend request management ─────────────────────────────────────────────────
// IMPORTANT: specific paths before parameterised ones to avoid route shadowing
router.get("/requests/received",             getReceivedRequests);
router.get("/requests/sent",                 getSentRequests);
router.get("/requests/count",                getPendingCount);
router.post("/request/:userId",              sendRequest);
router.patch("/requests/:requestId/accept",  acceptRequest);
router.patch("/requests/:requestId/reject",  rejectRequest);
router.delete("/requests/:requestId",        cancelRequest);

// ── Friends list ──────────────────────────────────────────────────────────────
router.get("/",           getFriends);
router.delete("/:userId", removeFriend);

export default router;
