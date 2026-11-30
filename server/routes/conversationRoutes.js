// server/routes/conversationRoutes.js
import { Router } from "express";
import {
  getConversations,
  createOrGetConversation,
  togglePin,
  clearChatForUser
} from "../controllers/conversationController.js";
import protect from "../middleware/auth.js";

const router = Router();

router.get("/", protect, getConversations);
router.post("/", protect, createOrGetConversation);
router.patch("/:id/pin", protect, togglePin);
router.post("/:id/clear", protect, clearChatForUser);

export default router;
