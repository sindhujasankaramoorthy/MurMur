// server/routes/userRoutes.js
import { Router } from "express";
import multer from "multer";
import { searchUsers, discoverUsers, getUserProfile, updateProfile } from "../controllers/userController.js";
import protect from "../middleware/auth.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 }  // 5 MB cap for avatars
});

const router = Router();

// Specific paths before parameterised ones
router.patch("/me",       protect, upload.single("avatar"), updateProfile); // PATCH /api/users/me
router.get("/search",     protect, searchUsers);    // /api/users/search?q=
router.get("/",           protect, discoverUsers);  // /api/users?q=&page=
router.get("/:userId",    protect, getUserProfile); // /api/users/:userId

export default router;
