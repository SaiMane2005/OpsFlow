import mongoose from "mongoose";
import User from "../models/User.js";
import Incident from "../models/Incident.js";

export async function connectDatabase(uri, options = {}) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, ...options });
    await Promise.all([User.init(), Incident.init()]);
  } catch {
    await mongoose.disconnect();
    throw new Error("MongoDB connection or index initialization failed. Check database access and configuration.");
  }
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}
