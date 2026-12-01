// server/routes/authRoutes.js
import { Router }  from "express";
import passport    from "passport";
import jwt         from "jsonwebtoken";
import {
  initRegistration,
  verifyRegistrationOTP,
  resendRegistrationOTP,
  login,
  getMe,
  completeOnboarding
} from "../controllers/authController.js";
import protect from "../middleware/auth.js";

const router = Router();

// ── Registration (OTP-gated) ──────────────────────────────────────────────────
router.post("/register/init",       initRegistration);
router.post("/register/verify-otp", verifyRegistrationOTP);
router.post("/register/resend-otp", resendRegistrationOTP);

// ── Login & session ───────────────────────────────────────────────────────────
router.post("/login", login);
router.get("/me",    protect, getMe);
router.patch("/onboarding/complete", protect, completeOnboarding);

// ── Google OAuth ──────────────────────────────────────────────────────────────
router.get("/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
    prompt: "select_account"   // always show account picker
  })
);

router.get("/google/callback", (req, res, next) => {
  passport.authenticate("google", { session: false }, async (err, result, info) => {
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

    if (err) {
      console.error("[Google OAuth] error:", err.message);
      return res.redirect(`${clientUrl}/login#google_error=server_error`);
    }

    if (!result) {
      // result is false when strategy calls done(null, false, info)
      const reason = info?.message || "google_failed";
      return res.redirect(`${clientUrl}/login#google_error=${encodeURIComponent(reason)}`);
    }

    const { user, isNew } = result;

    // Mark online
    try {
      user.isOnline = true;
      await user.save({ validateBeforeSave: false });
    } catch { /* non-critical */ }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d"
    });

    const params = new URLSearchParams({ google_token: token });
    if (isNew) params.set("new", "1");

    // Fragment, not query: never sent to servers, logs or Referer headers
    res.redirect(`${clientUrl}/login#${params.toString()}`);
  })(req, res, next);
});

export default router;
