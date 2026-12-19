import Incident from "../models/Incident.js";
import { SEVERITIES, STATUSES } from "../constants/domain.js";
import { assigneePopulation } from "./incidentUserRefs.js";

const countMatching = (field, value) => ({ $sum: { $cond: [{ $eq: [field, value] }, 1, 0] } });

export async function getStats(user) {
  const counts = {
    total: { $sum: 1 },
    open: countMatching("$status", STATUSES.OPEN),
    inProgress: countMatching("$status", STATUSES.IN_PROGRESS),
    resolved: countMatching("$status", STATUSES.RESOLVED),
    closed: countMatching("$status", STATUSES.CLOSED),
    critical: countMatching("$severity", "P1"),
    assignedToMe: countMatching("$assignedTo", user._id),
  };
  const severityCounts = Object.fromEntries(SEVERITIES.map((severity) => [
    severity, countMatching("$severity", severity),
  ]));
  const [stats] = await Incident.aggregate([
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $facet: {
        counts: [{ $group: { _id: null, ...counts, ...severityCounts } }, { $project: { _id: 0 } }],
        recentIncidents: [
          { $limit: 5 },
          { $project: { incidentId: 1, title: 1, affectedService: 1, severity: 1, status: 1, assignedTo: 1, createdAt: 1 } },
        ],
      },
    },
  ]);

  const totals = stats.counts[0] ?? {};
  return {
    ...Object.fromEntries(Object.keys(counts).map((key) => [key, totals[key] ?? 0])),
    recentIncidents: await Incident.populate(stats.recentIncidents, assigneePopulation),
    severityDistribution: Object.fromEntries(SEVERITIES.map((severity) => [severity, totals[severity] ?? 0])),
  };
}
