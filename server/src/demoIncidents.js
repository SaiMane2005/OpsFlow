import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { STATUSES } from "./constants/domain.js";

const { OPEN, IN_PROGRESS, RESOLVED, CLOSED } = STATUSES;
const minute = 60_000;

const scenarios = [
  ["database-connect", "Database connection failure", "Orders Database", "P1", OPEN,
    "Orders cannot be written because the checkout workers exhaust their database connection pool during peak traffic."],
  ["payment-timeout", "Payment gateway timeout", "Payments API", "P1", IN_PROGRESS,
    "Card authorization requests are timing out. Checkout keeps carts intact and asks customers to retry."],
  ["auth-errors", "Authentication API failure", "Identity API", "P1", CLOSED,
    "New sign-ins returned 503 after the identity API could no longer reach its signing service. Existing sessions continued working.",
    "Restored the signing service route, recovered sign-in traffic, and verified new sessions in each region."],
  ["deployment-failure", "Production deployment failure", "Release Pipeline", "P2", RESOLVED,
    "The checkout deployment paused when readiness probes failed on the new pods. The previous revision continued serving traffic.",
    "Reverted the health-check path change and verified the corrected release in the canary environment."],
  ["email-delay", "Email delivery delay", "Transactional Email", "P3", OPEN,
    "Order confirmations are queued for up to 18 minutes because the upstream mail provider is throttling delivery."],
  ["cpu-saturation", "High CPU utilization", "Catalog API", "P2", IN_PROGRESS,
    "Catalog workers are holding above 90 percent CPU after cache evictions increased serialization work."],
  ["redis-connect", "Redis connection issue", "Redis Cache", "P2", RESOLVED,
    "Read requests fell back to the primary database after cache clients failed to reconnect during a Redis failover.",
    "Refreshed the primary endpoint and verified cache hits recovered without another connection spike."],
  ["upload-errors", "File upload failure", "Media Uploads", "P2", CLOSED,
    "Attachments larger than 10 MB failed at the gateway while smaller uploads continued to succeed.",
    "Aligned the gateway upload limit with the storage service and verified both standard and multipart uploads."],
  ["api-latency", "API response latency", "Public API", "P3", IN_PROGRESS,
    "The product search endpoint routinely exceeds its latency target because an expensive facet query runs on cache misses."],
  ["dashboard-drift", "Dashboard metrics inconsistency", "Analytics Dashboard", "P4", RESOLVED,
    "The daily active user count differs between the overview and report export around midnight.",
    "Standardized both aggregations on UTC boundaries and reconciled the preceding seven days of counts."],
  ["certificate-expiry", "SSL certificate expiration", "Edge TLS", "P1", CLOSED,
    "The public edge certificate expired and browsers rejected HTTPS connections in one region.",
    "Deployed a renewed certificate, verified its full chain from the affected region, and checked the renewal alert."],
  ["job-failure", "Background job failure", "Billing Workers", "P2", RESOLVED,
    "A malformed invoice record caused the nightly reconciliation job to exit before processing later invoices.",
    "Quarantined the malformed record, replayed the job, and reconciled all pending invoices without duplicate writes."],
  ["notification-outage", "Notification service outage", "Push Notifications", "P1", OPEN,
    "Push workers stopped consuming delivery events, and the retry queue continues to grow."],
  ["replication-lag", "Database replication delay", "Reporting Database", "P3", IN_PROGRESS,
    "A read replica is several minutes behind after a large import, so fresh transactions are slow to appear in reports."],
  ["logging-gap", "Application logging issue", "Log Ingestion", "P4", OPEN,
    "Structured warning logs from one worker group are arriving without correlation IDs. Request processing is unaffected."],
];

export function buildDemoIncidents(admin, engineers, now = Date.now()) {
  return scenarios.map(([key, title, affectedService, severity, status, description, notes], index) => {
    // Stable IDs allow an insert-only upsert even if two seed processes overlap.
    const hexId = createHash("sha256").update("opsflow:demo:" + key).digest("hex").slice(0, 24);
    const _id = new mongoose.Types.ObjectId(hexId);
    const createdAt = new Date(now - (180 + index * 1100) * minute);
    const at = (minutes) => new Date(createdAt.getTime() + minutes * minute);
    const reporter = engineers[index % engineers.length]._id;
    const assignee = status !== OPEN || index % 3 === 1 ? reporter : null;
    const activityHistory = [{ type: "CREATED", actor: reporter, status: OPEN, at: createdAt }];
    if (assignee) {
      activityHistory.push({ type: "ASSIGNED", actor: admin._id, previousAssignee: null, assignee, at: at(8) });
    }
    if (status !== OPEN) {
      activityHistory.push({ type: "STATUS_CHANGED", actor: assignee, previousStatus: OPEN, status: IN_PROGRESS, at: at(22) });
    }
    const resolvedAt = notes ? at(70 + index * 3) : null;
    if (resolvedAt) {
      activityHistory.push({ type: "STATUS_CHANGED", actor: assignee, previousStatus: IN_PROGRESS, status: RESOLVED, at: resolvedAt });
    }
    const closedAt = status === CLOSED ? at(110 + index * 3) : null;
    if (closedAt) {
      activityHistory.push({ type: "STATUS_CHANGED", actor: admin._id, previousStatus: RESOLVED, status: CLOSED, at: closedAt });
    }
    return {
      _id, incidentId: "INC-" + hexId.toUpperCase(), title, affectedService, severity, status, description,
      reportedBy: reporter, assignedTo: assignee, resolutionNotes: notes ?? null,
      createdAt, updatedAt: activityHistory.at(-1).at, resolvedAt, closedAt, activityHistory,
    };
  });
}
