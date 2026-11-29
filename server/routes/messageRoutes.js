// server/routes/messageRoutes.js
import { Router } from "express";
import { getMessages, deleteMessage } from "../controllers/messageController.js";
import protect from "../middleware/auth.js";

const router = Router();

router.get("/:conversationId", protect, getMessages);
router.delete("/:messageId", protect, deleteMessage);

export default router;
