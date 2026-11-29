// server/config/db.js
import mongoose from "mongoose";

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.warn(
      "[DB] MONGO_URI is not set. Database-dependent features are unavailable.\n" +
      "     Add MONGO_URI to server/.env to enable MongoDB."
    );
    return;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`[DB] Connection error: ${err.message}`);
    process.exit(1);
  }
};

export default connectDB;
