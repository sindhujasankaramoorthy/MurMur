// server/models/PendingRegistration.js
import { Schema, model } from "mongoose";

const pendingSchema = new Schema({
  displayName:  { type: String, required: true },
  username:     { type: String, required: true },
  email:        { type: String, required: true, lowercase: true, trim: true },
  password:     { type: String, required: true },   // plain-text, TTL-cleared in 15 min

  otpHash:      { type: String, required: true },   // bcrypt hash of the 6-digit OTP
  otpExpiry:    { type: Date,   required: true },   // 5 min from last generate/resend

  attempts:     { type: Number, default: 0 },       // wrong-guess counter (max 5)
  resendCount:  { type: Number, default: 0 },       // total resends (max 3)
  lastResendAt: { type: Date   },                   // used for 60-s cooldown

  createdAt: { type: Date, default: Date.now, expires: 900 }  // auto-delete after 15 min
});

// One pending registration per email at a time
pendingSchema.index({ email: 1 }, { unique: true });

export default model("PendingRegistration", pendingSchema);
