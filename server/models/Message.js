// server/models/Message.js
import { Schema, model } from "mongoose";

const messageSchema = new Schema(
  {
    sender:           { type: Schema.Types.ObjectId, ref: "User", required: true },
    receiver:         { type: Schema.Types.ObjectId, ref: "User", required: true },
    conversationId:   { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    content:          { type: String, maxlength: 2000, default: "" },
    messageType:      { type: String, enum: ["text", "image", "video", "file", "voice"], default: "text" },
    status:           { type: String, enum: ["sent", "delivered", "seen"], default: "sent" },
    mediaUrl:         { type: String },
    originalFileName: { type: String },
    fileSize:         { type: Number },
    mimeType:         { type: String },
    voiceDuration:    { type: Number },   // seconds
    reactions: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        emoji:  { type: String, required: true }
      }
    ],
    replyTo: {
      messageId:   { type: Schema.Types.ObjectId },
      senderId:    { type: Schema.Types.ObjectId },
      senderName:  { type: String },
      content:     { type: String },
      messageType: { type: String },
      mediaUrl:    { type: String }
    },
    editedAt:           { type: Date },
    deletedForEveryone: { type: Boolean, default: false }
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ receiver: 1, status: 1 });

export default model("Message", messageSchema);
