// server/routes/notificationRoutes.js
import { Router } from "express";
import protect from "../middleware/auth.js";
import {
  getNotifications,
  getUnreadCount,
  markOneRead,
  markAllRead,
  deleteNotification
} from "../controllers/notificationController.js";

const router = Router();

router.get("/",              protect, getNotifications);
router.get("/unread-count",  protect, getUnreadCount);
router.patch("/read-all",    protect, markAllRead);
router.patch("/:id/read",    protect, markOneRead);
router.delete("/:id",        protect, deleteNotification);

export default router;
