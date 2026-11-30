// server/routes/qrRoutes.js
import { Router } from "express";
import protect from "../middleware/auth.js";
import { getMyQR, regenerateQR, lookupQR, qrLookupRateLimit } from "../controllers/qrController.js";

const router = Router();

router.use(protect);

router.get("/my-code",         getMyQR);
router.post("/regenerate",     regenerateQR);
router.get("/lookup/:token",   qrLookupRateLimit, lookupQR);

export default router;
