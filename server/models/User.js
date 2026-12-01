// server/models/User.js
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      required: [true, "Display name is required"],
      trim: true,
      maxlength: [50, "Display name cannot exceed 50 characters"]
    },
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9_]{3,30}$/, "Username must be 3–30 characters: letters, numbers, underscores only"]
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"]
    },
    password: {
      type: String,
      minlength: [6, "Password must be at least 6 characters"],
      select: false   // never returned in queries by default
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true
    },
    authMethod: {
      type: String,
      enum: ["email", "google"],
      default: "email"
    },
    profilePicture: {
      type: String,
      default: ""
    },
    bio: {
      type: String,
      default: "",
      maxlength: [160, "Bio cannot exceed 160 characters"]
    },
    birthdate: {
      type: Date,
      default: null
    },
    isOnline: {
      type: Boolean,
      default: false
    },
    lastSeenAt: {
      type: Date,
      default: null
    },
    qrToken: {
      type: String,
      unique: true,
      sparse: true   // allows multiple null values while keeping uniqueness on set values
    },
    privacy: {
      onlineStatus:    { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" },
      lastSeen:        { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" },
      profileVisible:  { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" },
      whoCanMessage:   { type: String, enum: ["everyone", "friends"],           default: "friends"  },
      profilePicture:  { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" },
      bio:             { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" }
    },
    // Onboarding tour — shown once after first registration
    onboardingCompleted: { type: Boolean, default: false },
    // Per-user pinned conversations
    pinnedConversations: [{ type: mongoose.Schema.Types.ObjectId, ref: "Conversation" }],
    // Web Push subscription endpoints (one per device/browser)
    pushSubscriptions: [
      {
        endpoint:   { type: String, required: true },
        keys:       {
          p256dh: { type: String, required: true },
          auth:   { type: String, required: true }
        },
        createdAt:  { type: Date, default: Date.now }
      }
    ],
    // Per-user clear-chat timestamps: messages before this date are hidden
    clearedChats: [
      {
        conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation" },
        clearedAt:      { type: Date, default: Date.now }
      }
    ]
  },
  {
    timestamps: true  // adds createdAt + updatedAt automatically
  }
);

// Hash password before saving when it has been modified (skip for Google-only accounts)
userSchema.pre("save", async function (next) {
  if (!this.isModified("password") || !this.password) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Instance method: compare a plain password against the stored hash
userSchema.methods.comparePassword = async function (plain) {
  return bcrypt.compare(plain, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;
