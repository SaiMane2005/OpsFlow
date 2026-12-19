import mongoose from "mongoose";
import { ACCOUNT_STATUSES, ROLES, STATUSES } from "../constants/domain.js";
import Incident from "../models/Incident.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { summaryUserRefs } from "./incidentUserRefs.js";

const nextStatus = {
  [STATUSES.OPEN]: STATUSES.IN_PROGRESS,
  [STATUSES.IN_PROGRESS]: STATUSES.RESOLVED,
  [STATUSES.RESOLVED]: STATUSES.CLOSED,
};

export function createIncident(input, user) {
  const _id = new mongoose.Types.ObjectId();
  return Incident.create({
    ...input,
    _id,
    incidentId: `INC-${String(_id).toUpperCase()}`,
    reportedBy: user._id,
    activityHistory: [{ type: "CREATED", actor: user._id, status: STATUSES.OPEN }],
  });
}

export async function getIncident(id) {
  const incident = id.toUpperCase().startsWith("INC-")
    ? await Incident.findOne({ incidentId: id.toUpperCase() })
    : await Incident.findById(id);

  if (!incident) throw new AppError("Incident not found", 404);
  return incident;
}

export async function listIncidents({ search, severity, status, assignedToMe, page, limit, sort }, user) {
  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (assignedToMe) filter.assignedTo = user._id;
  if (search && /^INC-[a-f\d]{0,24}$/i.test(search)) {
    filter.incidentId = { $regex: `^${search.toUpperCase()}` };
  } else if (search) {
    filter.$text = { $search: search };
  }

  const direction = sort === "oldest" ? 1 : -1;
  const [incidents, total] = await Promise.all([
    Incident.find(filter).select("-activityHistory")
      .populate(summaryUserRefs)
      .sort({ createdAt: direction, _id: direction }).skip((page - 1) * limit).limit(limit),
    Incident.countDocuments(filter),
  ]);
  return { incidents, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

function requireMutable(incident) {
  if (incident.status === STATUSES.CLOSED) throw new AppError("Closed incidents cannot be modified", 409);
}

export async function assignIncident(id, { assignedTo }, actor) {
  const incident = await getIncident(id);
  requireMutable(incident);
  const engineer = await User.findById(assignedTo);
  if (!engineer) throw new AppError("Assignee not found", 404);
  if (engineer.role !== ROLES.ENGINEER) throw new AppError("Assignee must be an engineer", 400);
  if (engineer.status !== ACCOUNT_STATUSES.APPROVED) throw new AppError("Assignee must be an approved engineer", 400);
  if (engineer._id.equals(incident.assignedTo)) return incident;

  incident.activityHistory.push({
    type: "ASSIGNED", actor: actor._id, previousAssignee: incident.assignedTo, assignee: engineer._id,
  });
  incident.assignedTo = engineer._id;
  return incident.save();
}

export async function changeStatus(id, { status, resolutionNotes }, actor) {
  const incident = await getIncident(id);
  const admin = actor.role === ROLES.ADMIN;
  if (!admin && (!actor._id.equals(incident.assignedTo) || status === STATUSES.CLOSED)) {
    throw new AppError("Insufficient permissions to change incident status", 403);
  }
  requireMutable(incident);
  if (nextStatus[incident.status] !== status) throw new AppError("Invalid status transition", 409);
  if (status === STATUSES.RESOLVED && !resolutionNotes) {
    throw new AppError("Resolution notes are required", 400);
  }
  if (status !== STATUSES.RESOLVED && resolutionNotes !== undefined) {
    throw new AppError("Resolution notes can only be set when resolving an incident", 400);
  }

  const at = new Date();
  incident.activityHistory.push({
    type: "STATUS_CHANGED", actor: actor._id, previousStatus: incident.status, status, at,
  });
  incident.status = status;
  if (status === STATUSES.RESOLVED) {
    incident.resolutionNotes = resolutionNotes;
    incident.resolvedAt = at;
  }
  if (status === STATUSES.CLOSED) incident.closedAt = at;
  return incident.save();
}
