// server/controllers/authController.js
import { randomInt } from "crypto";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import PendingRegistration from "../models/PendingRegistration.js";
import { sendOTPEmail } from "../utils/email.js";

// ── Helpers ───────────────────────────────────────────────────────────────────

const SHORT_JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
export const LONG_JWT_EXPIRES_IN = process.env.JWT_LONG_EXPIRES_IN || "90d";

const signToken = (id, expiresIn = LONG_JWT_EXPIRES_IN) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn });

// Short-lived token that proves the client owns a pending registration slot.
// Never contains the OTP itself.
const signSessionToken = (pendingId) =>
  jwt.sign({ pendingId }, process.env.JWT_SECRET, { expiresIn: "15m" });

const verifySessionToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET);

// Fields safe to return to the client — never includes the password hash
const safeUser = (user) => ({
  _id: user._id,
  displayName: user.displayName,
  username: user.username,
  email: user.email,
  profilePicture: user.profilePicture,
  bio: user.bio,
  isOnline: user.isOnline,
  authMethod: user.authMethod || "email",
  onboardingCompleted: user.onboardingCompleted || false,
  createdAt: user.createdAt
});

// Mask email for safe display: alex***@gmail.com
const maskEmail = (email) => {
  const [local, domain] = email.split("@");
  const visible = local.slice(0, Math.min(3, local.length));
  return `${visible}***@${domain}`;
};

// Generate a 6-digit numeric OTP
const generateOTP = () => String(randomInt(100000, 999999));

const OTP_TTL_MS    = 5 * 60 * 1000;   // 5 minutes
const MAX_ATTEMPTS  = 5;
const MAX_RESENDS   = 3;
const RESEND_WAIT_S = 60;              // 60-second cooldown

// ── POST /api/auth/register/init ──────────────────────────────────────────────
// Validate inputs, check uniqueness, send OTP, store pending registration.
export const initRegistration = async (req, res, next) => {
  try {
    const { displayName, username, email, password } = req.body;

    if (!displayName || !username || !email || !password) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters." });
    }
    if (!/^[a-z0-9_]{3,30}$/.test(username.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: "Username must be 3–30 characters: letters, numbers, underscores only."
      });
    }

    const cleanEmail    = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();

    // Check for existing verified users
    const existing = await User.findOne({ $or: [{ email: cleanEmail }, { username: cleanUsername }] });
    if (existing) {
      const field = existing.email === cleanEmail ? "email" : "username";
      return res.status(409).json({ success: false, message: `That ${field} is already in use.` });
    }

    // Resend cooldown: if a pending doc already exists, enforce cooldown
    const existingPending = await PendingRegistration.findOne({ email: cleanEmail });
    if (existingPending) {
      if (existingPending.resendCount >= MAX_RESENDS) {
        return res.status(429).json({
          success: false,
          message: "Too many verification attempts. Please wait 15 minutes and try again."
        });
      }
      if (existingPending.lastResendAt) {
        const secondsSinceResend = (Date.now() - existingPending.lastResendAt.getTime()) / 1000;
        if (secondsSinceResend < RESEND_WAIT_S) {
          return res.status(429).json({
            success: false,
            message: `Please wait ${Math.ceil(RESEND_WAIT_S - secondsSinceResend)} seconds before requesting a new code.`
          });
        }
      }
    }

    const otp      = generateOTP();
    const otpHash  = await bcrypt.hash(otp, 10);
    const otpExpiry = new Date(Date.now() + OTP_TTL_MS);

    const pending = await PendingRegistration.findOneAndUpdate(
      { email: cleanEmail },
      {
        displayName: displayName.trim(),
        username:    cleanUsername,
        email:       cleanEmail,
        password,
        otpHash,
        otpExpiry,
        attempts:    0,
        $inc:        { resendCount: existingPending ? 1 : 0 },
        lastResendAt: existingPending ? new Date() : undefined,
        createdAt:   new Date()
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    try {
      await sendOTPEmail(cleanEmail, displayName.trim(), otp);
    } catch (emailErr) {
      await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
      console.error("[OTP] Email send failed:", emailErr.message);
      return res.status(503).json({
        success: false,
        message: "Could not send the verification email. Please try again."
      });
    }

    res.status(200).json({
      success:      true,
      message:      "Verification code sent to your email.",
      sessionToken: signSessionToken(pending._id.toString()),
      maskedEmail:  maskEmail(cleanEmail),
      expiresAt:    otpExpiry.toISOString()
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/register/verify-otp ───────────────────────────────────────
// Verify the OTP. On success, create the User and return a JWT.
export const verifyRegistrationOTP = async (req, res, next) => {
  try {
    const { sessionToken, otp } = req.body;

    if (!sessionToken || !otp) {
      return res.status(400).json({ success: false, message: "Session token and OTP are required." });
    }

    // Validate the 6-digit format without revealing what's wrong
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: "Please enter a valid 6-digit code." });
    }

    let decoded;
    try {
      decoded = verifySessionToken(sessionToken);
    } catch {
      return res.status(401).json({ success: false, message: "Session expired. Please restart registration." });
    }

    const pending = await PendingRegistration.findById(decoded.pendingId);
    if (!pending) {
      return res.status(404).json({ success: false, message: "Session not found or expired. Please restart registration." });
    }

    if (pending.otpExpiry < new Date()) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      return res.status(410).json({ success: false, message: "Verification code has expired. Please restart registration.", expired: true });
    }

    if (pending.attempts >= MAX_ATTEMPTS) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      return res.status(429).json({ success: false, message: "Too many incorrect attempts. Please restart registration.", locked: true });
    }

    const match = await bcrypt.compare(otp, pending.otpHash);
    if (!match) {
      pending.attempts += 1;
      await pending.save();
      const remaining = MAX_ATTEMPTS - pending.attempts;
      return res.status(400).json({
        success: false,
        message: remaining > 0
          ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many incorrect attempts. Please restart registration.",
        attemptsLeft: remaining
      });
    }

    // OTP correct — create the verified user
    // Check uniqueness one more time (race-condition guard)
    const conflict = await User.findOne({
      $or: [{ email: pending.email }, { username: pending.username }]
    });
    if (conflict) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      const field = conflict.email === pending.email ? "email" : "username";
      return res.status(409).json({ success: false, message: `That ${field} is already in use.` });
    }

    const user = await User.create({
      displayName: pending.displayName,
      username:    pending.username,
      email:       pending.email,
      password:    pending.password   // User pre-save hook hashes this
    });

    await PendingRegistration.deleteOne({ _id: pending._id });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      message: "Email verified! Welcome to MurMur.",
      token,
      user: safeUser(user)
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/register/resend-otp ───────────────────────────────────────
// Generate a fresh OTP and re-send the email (rate-limited).
export const resendRegistrationOTP = async (req, res, next) => {
  try {
    const { sessionToken } = req.body;

    if (!sessionToken) {
      return res.status(400).json({ success: false, message: "Session token is required." });
    }

    let decoded;
    try {
      decoded = verifySessionToken(sessionToken);
    } catch {
      return res.status(401).json({ success: false, message: "Session expired. Please restart registration." });
    }

    const pending = await PendingRegistration.findById(decoded.pendingId);
    if (!pending) {
      return res.status(404).json({ success: false, message: "Session not found. Please restart registration." });
    }

    if (pending.resendCount >= MAX_RESENDS) {
      return res.status(429).json({ success: false, message: "Maximum resend limit reached. Please wait 15 minutes." });
    }

    if (pending.lastResendAt) {
      const elapsed = (Date.now() - pending.lastResendAt.getTime()) / 1000;
      if (elapsed < RESEND_WAIT_S) {
        return res.status(429).json({
          success: false,
          message: `Please wait ${Math.ceil(RESEND_WAIT_S - elapsed)} more seconds.`,
          waitSeconds: Math.ceil(RESEND_WAIT_S - elapsed)
        });
      }
    }

    const otp       = generateOTP();
    const otpHash   = await bcrypt.hash(otp, 10);
    const otpExpiry = new Date(Date.now() + OTP_TTL_MS);

    pending.otpHash      = otpHash;
    pending.otpExpiry    = otpExpiry;
    pending.attempts     = 0;
    pending.resendCount += 1;
    pending.lastResendAt = new Date();
    await pending.save();

    await sendOTPEmail(pending.email, pending.displayName, otp);

    res.json({
      success:   true,
      message:   "A new verification code has been sent.",
      expiresAt: otpExpiry.toISOString()
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/login ──────────────────────────────────────────────────────
export const login = async (req, res, next) => {
  try {
    const { identifier, password, rememberMe = true } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Email (or username) and password are required."
      });
    }

    const id = identifier.trim().toLowerCase();

    const user = await User.findOne(
      id.includes("@") ? { email: id } : { username: id }
    ).select("+password +authMethod");

    // Google-only account — no password to compare
    if (user && user.authMethod === "google") {
      return res.status(401).json({
        success: false,
        message: "This account was created with Google. Please use the \"Continue with Google\" button to sign in.",
        googleAccount: true
      });
    }

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials. Please check your email and password."
      });
    }

    const expiresIn = rememberMe === false ? SHORT_JWT_EXPIRES_IN : LONG_JWT_EXPIRES_IN;
    const token = signToken(user._id, expiresIn);

    res.json({
      success: true,
      message: "Logged in successfully.",
      token,
      user: safeUser(user)
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/auth/me (protected) ──────────────────────────────────────────────
// Supports sliding session renewal: if token was issued > 24h ago (or explicitly
// requested), issue a fresh long-lived token so active users stay signed in.
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const tokenAgeSec = req.tokenIssuedAt
      ? Math.floor(Date.now() / 1000) - req.tokenIssuedAt
      : Infinity;
    const shouldRefresh = tokenAgeSec > 86400; // renew once a day on active use

    res.json({
      success: true,
      user: safeUser(user),
      ...(shouldRefresh ? { token: signToken(user._id) } : {})
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/auth/onboarding/complete (protected) ──────────────────────────
export const completeOnboarding = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.userId, { onboardingCompleted: true });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
