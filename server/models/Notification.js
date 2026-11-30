// server/models/Notification.js
import { Schema, model } from "mongoose";

const notificationSchema = new Schema(
  {
    recipient:  { type: Schema.Types.ObjectId, ref: "User", required: true },
    sender:     { type: Schema.Types.ObjectId, ref: "User" },
    type:       {
      type: String,
      enum: ["friend_request", "friend_accepted", "new_message", "missed_call"],
      required: true
    },
    message:    { type: String, required: true },
    relatedId:  { type: Schema.Types.ObjectId },  // conversationId or friendRequestId
    isRead:     { type: Boolean, default: false }
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });

export default model("Notification", notificationSchema);
