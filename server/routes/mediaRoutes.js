// server/routes/mediaRoutes.js
import { Router } from "express";
import multer from "multer";
import { uploadMedia } from "../controllers/mediaController.js";
import protect from "../middleware/auth.js";

// ── Multer config ─────────────────────────────────────────────────────────────
// Memory storage: files are held in RAM as Buffer, never written to disk.
// The hard 50 MB limit here is a safety net; per-type limits are enforced in
// the controller once the MIME type is known.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }  // 50 MB hard cap
});

const router = Router();

router.post("/upload", protect, upload.single("file"), uploadMedia);

export default router;
