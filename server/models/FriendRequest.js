// server/models/FriendRequest.js
import { Schema, model } from "mongoose";

const friendRequestSchema = new Schema(
  {
    sender:   { type: Schema.Types.ObjectId, ref: "User", required: true },
    receiver: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status:   { type: String, enum: ["pending", "accepted"], default: "pending" }
  },
  { timestamps: true }
);

// One request per ordered pair; prevents duplicate requests in the same direction
friendRequestSchema.index({ sender: 1, receiver: 1 }, { unique: true });
friendRequestSchema.index({ receiver: 1, status: 1 });
friendRequestSchema.index({ sender:   1, status: 1 });

export default model("FriendRequest", friendRequestSchema);
