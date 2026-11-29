// server/controllers/authController.js
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// ── Helpers ───────────────────────────────────────────────────────────────────

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });

// Fields safe to return to the client — never includes the password hash
const safeUser = (user) => ({
  _id: user._id,
  displayName: user.displayName,
  username: user.username,
  email: user.email,
  profilePicture: user.profilePicture,
  bio: user.bio,
  isOnline: user.isOnline,
  createdAt: user.createdAt
});

// ── POST /api/auth/register ───────────────────────────────────────────────────
export const register = async (req, res, next) => {
  try {
    const { displayName, username, email, password } = req.body;

    // Field presence check
    if (!displayName || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Display name, username, email and password are all required."
      });
    }

    // Basic email format check
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }

    // Password length (matches frontend validation)
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters." });
    }

    // Mongoose will enforce uniqueness — duplicate key errors are caught by errorHandler
    const user = await User.create({
      displayName: displayName.trim(),
      username: username.toLowerCase().trim(),
      email: email.toLowerCase().trim(),
      password
    });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      message: "Account created successfully. Welcome to PingUp!",
      token,
      user: safeUser(user)
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/login ──────────────────────────────────────────────────────
export const login = async (req, res, next) => {
  try {
    // The frontend sends `identifier` which is either an email or username
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Email (or username) and password are required."
      });
    }

    const id = identifier.trim().toLowerCase();

    // Find by email or username — explicitly select password since it's select:false
    const user = await User.findOne(
      id.includes("@") ? { email: id } : { username: id }
    ).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      // Intentionally vague — do not reveal whether email/username exists
      return res.status(401).json({
        success: false,
        message: "Invalid credentials. Please check your email and password."
      });
    }

    // Mark online
    user.isOnline = true;
    await user.save({ validateBeforeSave: false });

    const token = signToken(user._id);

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
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    res.json({ success: true, user: safeUser(user) });
  } catch (err) {
    next(err);
  }
};
