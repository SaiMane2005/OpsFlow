import mongoose from "mongoose";
import { SEVERITIES, STATUSES } from "../constants/domain.js";

const { ObjectId } = mongoose.Schema.Types;

const activitySchema = new mongoose.Schema({
  type: { type: String, enum: ["CREATED", "ASSIGNED", "STATUS_CHANGED"], required: true },
  actor: { type: ObjectId, ref: "User", required: true },
  at: { type: Date, default: Date.now, required: true },
  previousAssignee: { type: ObjectId, ref: "User" },
  assignee: { type: ObjectId, ref: "User" },
  previousStatus: { type: String, enum: Object.values(STATUSES) },
  status: { type: String, enum: Object.values(STATUSES) },
}, { _id: false });

const incidentSchema = new mongoose.Schema({
  incidentId: { type: String, required: true, unique: true, immutable: true },
  title: { type: String, required: true, maxlength: 150 },
  description: { type: String, required: true, maxlength: 5000 },
  affectedService: { type: String, required: true, maxlength: 100 },
  severity: { type: String, enum: SEVERITIES, required: true },
  status: { type: String, enum: Object.values(STATUSES), default: STATUSES.OPEN, required: true },
  reportedBy: { type: ObjectId, ref: "User", required: true },
  assignedTo: { type: ObjectId, ref: "User", default: null },
  resolutionNotes: { type: String, maxlength: 5000, default: null },
  resolvedAt: { type: Date, default: null },
  closedAt: { type: Date, default: null },
  activityHistory: { type: [activitySchema], default: [] },
}, {
  timestamps: true,
  optimisticConcurrency: true,
  toJSON: {
    transform(_document, result) {
      delete result.__v;
    },
  },
});

incidentSchema.index({ createdAt: -1, _id: -1 });
incidentSchema.index({ status: 1, createdAt: -1, _id: -1 });
incidentSchema.index({ severity: 1, createdAt: -1, _id: -1 });
incidentSchema.index({ assignedTo: 1, createdAt: -1, _id: -1 });
incidentSchema.index({ title: "text" }, { default_language: "none" });

export default mongoose.model("Incident", incidentSchema);
