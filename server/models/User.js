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
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false   // never returned in queries by default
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
    isOnline: {
      type: Boolean,
      default: false
    },
    privacy: {
      onlineStatus:    { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" },
      lastSeen:        { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" },
      profileVisible:  { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" },
      whoCanMessage:   { type: String, enum: ["everyone", "friends"],           default: "friends"  },
      profilePicture:  { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" },
      bio:             { type: String, enum: ["everyone", "friends", "nobody"], default: "everyone" }
    }
  },
  {
    timestamps: true  // adds createdAt + updatedAt automatically
  }
);

// Hash password before saving when it has been modified
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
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
