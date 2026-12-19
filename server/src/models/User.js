import mongoose from "mongoose";
import { ACCOUNT_STATUSES, ROLES } from "../constants/domain.js";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: Object.values(ROLES), default: ROLES.ENGINEER, required: true },
  status: { type: String, enum: Object.values(ACCOUNT_STATUSES), default: ACCOUNT_STATUSES.PENDING, required: true },
  tokenVersion: { type: Number, default: 0, required: true },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      delete result.passwordHash;
      delete result.tokenVersion;
      delete result.__v;
    },
  },
});

export default mongoose.model("User", userSchema);
