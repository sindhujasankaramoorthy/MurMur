// server/routes/userRoutes.js
import { Router } from "express";
import { searchUsers, discoverUsers, getUserProfile } from "../controllers/userController.js";
import protect from "../middleware/auth.js";

const router = Router();

// Specific paths before parameterised ones
router.get("/search",   protect, searchUsers);    // /api/users/search?q=
router.get("/",        protect, discoverUsers);    // /api/users?q=&page=
router.get("/:userId", protect, getUserProfile);  // /api/users/:userId

export default router;
