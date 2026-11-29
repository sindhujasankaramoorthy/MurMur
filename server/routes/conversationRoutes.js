// server/routes/conversationRoutes.js
import { Router } from "express";
import { getConversations, createOrGetConversation } from "../controllers/conversationController.js";
import protect from "../middleware/auth.js";

const router = Router();

router.get("/", protect, getConversations);
router.post("/", protect, createOrGetConversation);

export default router;
