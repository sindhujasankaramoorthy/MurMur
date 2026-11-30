// server/routes/messageRoutes.js
import { Router } from "express";
import { getMessages, deleteMessage, searchMessages } from "../controllers/messageController.js";
import protect from "../middleware/auth.js";

const router = Router();

router.get("/search/:conversationId", protect, searchMessages);
router.get("/:conversationId", protect, getMessages);
router.delete("/:messageId", protect, deleteMessage);

export default router;
