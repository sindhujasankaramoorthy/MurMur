// server/models/Call.js
import { Schema, model } from "mongoose";

const callSchema = new Schema(
  {
    callId:     { type: String, required: true, unique: true, index: true },
    caller:     { type: Schema.Types.ObjectId, ref: "User", required: true },
    recipient:  { type: Schema.Types.ObjectId, ref: "User", required: true },
    type:       { type: String, enum: ["voice", "video"], default: "voice" },
    status:     { type: String, enum: ["completed", "missed", "declined", "cancelled", "failed"], default: "missed" },
    startedAt:  { type: Date, default: Date.now },
    answeredAt: { type: Date },
    endedAt:    { type: Date },
    duration:   { type: Number, default: 0 }  // seconds
  },
  { timestamps: true }
);

callSchema.index({ caller: 1, createdAt: -1 });
callSchema.index({ recipient: 1, createdAt: -1 });

export default model("Call", callSchema);
