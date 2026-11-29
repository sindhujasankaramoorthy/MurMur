// server/routes/userSettingsRoutes.js
import { Router } from "express";
import protect from "../middleware/auth.js";
import {
  getPrivacy,
  updatePrivacy,
  changePassword,
  deleteAccount
} from "../controllers/userSettingsController.js";

const router = Router();

router.get("/privacy",    protect, getPrivacy);
router.patch("/privacy",  protect, updatePrivacy);
router.patch("/password", protect, changePassword);
router.delete("/me",      protect, deleteAccount);

export default router;
