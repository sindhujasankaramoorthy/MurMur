// Run: node --env-file=.env test-cloudinary.js
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure:     true
});

console.log("Testing with:");
console.log("  cloud_name:", process.env.CLOUDINARY_CLOUD_NAME);
console.log("  api_key   :", process.env.CLOUDINARY_API_KEY);
console.log("  api_secret:", process.env.CLOUDINARY_API_SECRET?.slice(0, 4) + "...");

// Test 1: ping
try {
  const ping = await cloudinary.api.ping();
  console.log("\n✅ Ping OK:", ping.status);
} catch (err) {
  console.log("\n❌ Ping FAILED:", err.message);
}

// Test 2: upload a 1x1 red pixel PNG
const tiny1x1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI6QAAAABJRU5ErkJggg==";
try {
  const up = await cloudinary.uploader.upload(tiny1x1, {
    folder: "pingup/images",
    resource_type: "image"
  });
  console.log("✅ Upload OK:", up.secure_url);
} catch (err) {
  console.log("❌ Upload FAILED:", err.message);
  console.log("   Full error:", JSON.stringify(err, null, 2));
}
