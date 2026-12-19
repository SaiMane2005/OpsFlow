import { z } from "zod";
import { SEVERITIES, STATUSES } from "../constants/domain.js";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const severity = z.enum(SEVERITIES);
const status = z.enum(STATUSES);
const content = (max) => z.string().trim().min(1).max(max);
const positiveInt = (max) => z.string().regex(/^[1-9]\d*$/)
  .transform(Number).pipe(z.number().int().max(max));

export const incidentParams = z.strictObject({
  id: z.union([objectId, z.string().regex(/^INC-[a-f0-9]{24}$/i)]),
});
export const newIncident = z.strictObject({
  title: content(150),
  description: content(5000),
  affectedService: content(100),
  severity,
});
export const assignment = z.strictObject({ assignedTo: objectId });
export const statusUpdate = z.strictObject({
  status,
  resolutionNotes: content(5000).optional(),
});
export const incidentFilters = z.strictObject({
  search: z.string().trim().min(1).max(100).optional(),
  severity: severity.optional(),
  status: status.optional(),
  assignedToMe: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  page: positiveInt(1000000).default(1),
  limit: positiveInt(100).default(20),
  sort: z.enum(["newest", "oldest"]).default("newest"),
});
