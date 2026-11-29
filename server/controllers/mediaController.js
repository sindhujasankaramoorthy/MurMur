// server/controllers/mediaController.js
import { v2 as cloudinary } from "cloudinary";
import Conversation from "../models/Conversation.js";

const MIME_TO_TYPE = {
  "image/jpeg":  "image",
  "image/jpg":   "image",
  "image/png":   "image",
  "image/webp":  "image",
  "video/mp4":   "video",
  "video/webm":  "video",
  "audio/webm":  "voice",
  "audio/ogg":   "voice",
  "audio/mp4":   "voice",
  "audio/mpeg":  "voice",
  "audio/wav":   "voice",
  "application/pdf": "file",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "file",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "file",
  "text/plain":  "file"
};

const SIZE_LIMITS = {
  image: 10 * 1024 * 1024,
  video: 50 * 1024 * 1024,
  voice:  5 * 1024 * 1024,
  file:  20 * 1024 * 1024
};

export const uploadMedia = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file provided" });
    }

    const { conversationId } = req.body;
    if (!conversationId) {
      return res.status(400).json({ success: false, message: "conversationId is required" });
    }

    const conv = await Conversation.findOne({ _id: conversationId, participants: req.userId });
    if (!conv) {
      return res.status(403).json({ success: false, message: "Not a participant in this conversation" });
    }

    const { mimetype, originalname, buffer, size } = req.file;

    const messageType = MIME_TO_TYPE[mimetype];
    if (!messageType) {
      return res.status(400).json({ success: false, message: "File type not permitted" });
    }

    if (size > SIZE_LIMITS[messageType]) {
      const limitMB = (SIZE_LIMITS[messageType] / (1024 * 1024)).toFixed(0);
      return res.status(400).json({
        success: false,
        message: `File too large. Maximum size for ${messageType}s is ${limitMB} MB`
      });
    }

    const resourceType = messageType === "image" ? "image"
                       : messageType === "video" ? "video"
                       : "raw"; // voice + documents

    const b64 = `data:${mimetype};base64,${buffer.toString("base64")}`;

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key:    process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure:     true
    });

    let result;
    try {
      result = await cloudinary.uploader.upload(b64, {
        folder:        `pingup/${messageType}s`,
        resource_type: resourceType,
        use_filename:  false
      });
    } catch (cloudErr) {
      return res.status(502).json({ success: false, message: `Upload failed: ${cloudErr.message || "cloudinary error"}` });
    }

    res.status(201).json({
      success:          true,
      mediaUrl:         result.secure_url,
      messageType,
      originalFileName: originalname,
      fileSize:         size,
      mimeType:         mimetype
    });
  } catch (err) {
    next(err);
  }
};
