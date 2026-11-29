// server/models/Conversation.js
import { Schema, model } from "mongoose";

const conversationSchema = new Schema(
  {
    participants:   [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    lastMessage:    { type: Schema.Types.ObjectId, ref: "Message", default: null },
    lastMessageAt:  { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Speed up "find conversation between two specific users"
conversationSchema.index({ participants: 1 });

export default model("Conversation", conversationSchema);
