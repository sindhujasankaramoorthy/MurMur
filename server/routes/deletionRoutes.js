// server/routes/deletionRoutes.js
import { Router } from "express";
import protect from "../middleware/auth.js";
import { requestDeletionOTP, confirmDeletion } from "../controllers/deletionController.js";

const router = Router();

router.post("/request-otp", protect, requestDeletionOTP);
router.delete("/confirm",   protect, confirmDeletion);

export default router;
