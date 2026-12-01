// server/server.js
import "dotenv/config";
import { createServer } from "http";
import express from "express";
import passport from "passport";
import { initPassport } from "./config/passport.js";
import cors from "cors";
import connectDB from "./config/db.js";
import { initSocket, resetPresence } from "./socket/index.js";
import authRoutes from "./routes/authRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import friendRoutes from "./routes/friendRoutes.js";
import mediaRoutes from "./routes/mediaRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import userSettingsRoutes from "./routes/userSettingsRoutes.js";
import callRoutes     from "./routes/callRoutes.js";
import deletionRoutes from "./routes/deletionRoutes.js";
import qrRoutes      from "./routes/qrRoutes.js";
import pushRoutes    from "./routes/pushRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import notFound from "./middleware/notFound.js";

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────────────────────
// Reflect any origin back so tunnel / LAN URLs work in dev without changing config.
// In production set NODE_ENV=production and CLIENT_ORIGIN to lock it down.
app.use(cors({
  origin: process.env.NODE_ENV === "production"
    ? (process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || "http://localhost:5173")
    : (origin, cb) => cb(null, origin || "*"),
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Passport (stateless — no session needed, we use JWT)
initPassport();
app.use(passport.initialize());

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "MurMur backend is running 🚀",
    version: "1.0.0",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString()
  });
});

// ── API routes ────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/media", mediaRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userSettingsRoutes);
app.use("/api/calls",    callRoutes);
app.use("/api/deletion", deletionRoutes);
app.use("/api/qr",       qrRoutes);
app.use("/api/push",     pushRoutes);

// ── 404 + error handler (must be last) ───────────────────────────────────────
app.use("/api", notFound);
app.use(errorHandler);

// ── Boot ──────────────────────────────────────────────────────────────────────
const start = async () => {
  await connectDB();
  await resetPresence();

  const httpServer = createServer(app);
  initSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`\n[Server] MurMur API    → http://localhost:${PORT}/api`);
    console.log(`[Server] Socket.IO     → ws://localhost:${PORT}`);
    console.log(`[Server] Health check  → http://localhost:${PORT}/api/health\n`);
  });
};

start();
