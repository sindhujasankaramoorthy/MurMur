// server/models/Message.js
import { Schema, model } from "mongoose";

const messageSchema = new Schema(
  {
    sender:           { type: Schema.Types.ObjectId, ref: "User", required: true },
    receiver:         { type: Schema.Types.ObjectId, ref: "User", required: true },
    conversationId:   { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    content:          { type: String, maxlength: 2000, default: "" },
    messageType:      { type: String, enum: ["text", "image", "video", "file", "voice", "call", "location"], default: "text" },
    status:           { type: String, enum: ["sent", "delivered", "seen"], default: "sent" },
    callData: {
      callId:    { type: String },
      callType:  { type: String, enum: ["voice", "video"] },
      status:    { type: String, enum: ["completed", "missed", "declined", "cancelled"] },
      duration:  { type: Number, default: 0 }
    },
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
    locationData: {
      lat:       { type: Number },
      lng:       { type: Number },
      label:     { type: String, maxlength: 300 },
      accuracy:  { type: Number },
      isLive:    { type: Boolean, default: false },
      duration:  { type: Number },   // seconds: 900, 3600, 28800
      expiresAt: { type: Date },
      stopped:   { type: Boolean, default: false }
    },
    editedAt:           { type: Date },
    deletedForEveryone: { type: Boolean, default: false }
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ receiver: 1, status: 1 });

export default model("Message", messageSchema);
