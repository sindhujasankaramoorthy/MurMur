// server/models/DeletionOTP.js
import { Schema, model } from "mongoose";

const deletionOTPSchema = new Schema({
  userId:       { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  otpHash:      { type: String, required: true },
  otpExpiry:    { type: Date,   required: true },
  attempts:     { type: Number, default: 0 },
  resendCount:  { type: Number, default: 0 },
  lastResendAt: { type: Date },
  createdAt:    { type: Date,   default: Date.now, expires: 900 }   // auto-delete after 15 min
});

export default model("DeletionOTP", deletionOTPSchema);
