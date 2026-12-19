# OpsFlow API

Base path is `/api/v1`. Send JSON bodies with `Content-Type: application/json`. All endpoints return JSON. Successful resource responses use `{"success":true,"data":...}`. Errors use `{"success":false,"message":"..."}`. Health and logout return a message in place of data.

## Sessions and permissions

Set `credentials: "include"` in browser requests. Add `X-CSRF-Protection: 1` to every POST and PATCH, including register, login, logout and account review. Browser Origin must match `CLIENT_URL` exactly. The API grants credentialed CORS only to that origin. Login sets a one-hour HTTP-only, host-only, SameSite=Lax cookie. In production it uses a Secure `__Host-` cookie over HTTPS. Serve the frontend and API on the same site so browsers can send the cookie.

Protected resources require an approved account and a JWT whose `tokenVersion` matches the current user. Logout clears the browser cookie and increments that version, signing the user out on every device. A stale or expired cookie can be cleared without affecting newer sessions. Older unversioned cookies require a fresh sign-in.

Registration and incident creation return `201`. Other successful requests return `200`. Missing or invalid authentication returns `401`. Permission and CSRF failures return `403`. Malformed or invalid input returns `400`. Missing records return `404`, state conflicts and duplicate emails return `409`, and authentication rate limits return `429`.

## Health, authentication and users

| Method and path | Request body | Access and response |
| --- | --- | --- |
| GET /health | None | Public. Message `OpsFlow API is running`. |
| POST /auth/register | `{"name":"Jane Smith","email":"jane@example.com","password":"<password>"}` | Public. Returns a new PENDING engineer without issuing a session. Role and status are server-controlled. Passwords must be at least 12 characters and at most 72 UTF-8 bytes. |
| POST /auth/login | `{"email":"jane@example.com","password":"<password>"}` | Public. Sets the session cookie and returns the approved user. Invalid credentials return 401. Valid credentials for pending or rejected accounts return 403. |
| POST /auth/logout | None | Public and idempotent. Clears the cookie and returns message `Logged out`. |
| GET /auth/me | None | Signed-in user. Returns the current user. |
| GET /users | None | ADMIN. Returns approved engineers ordered by name for the assignment picker. |
| GET /users/pending | None | ADMIN. Returns pending engineer accounts ordered by request date, including unreviewed legacy engineers. |
| PATCH /users/:id/status | `{"status":"APPROVED"}` or `{"status":"REJECTED"}` | ADMIN. Reviews a pending engineer and returns the updated account. An account that is no longer pending or eligible returns 409. |

User objects include `_id`, `name`, `email`, `role`, `status`, `createdAt` and `updatedAt`. Account review responses use only `_id`, `name`, `email`, `status` and `createdAt`. Seeded administrators start approved. Registration is limited to 20 requests per IP per 15 minutes. Login is limited to 10 attempts per IP per 15 minutes and five validated requests per normalized email per five minutes, regardless of outcome. The limits are in-memory per process and expire automatically. Throttled responses return `Retry-After`.

## Incidents

| Method and path | Request body | Access and response |
| --- | --- | --- |
| POST /incidents | `{"title":"Gateway unavailable","description":"Requests are timing out","affectedService":"Gateway","severity":"P1"}` | Any signed-in user. Returns the new OPEN incident and its creation activity. |
| GET /incidents | None | Any signed-in user. Returns a paginated incident array. |
| GET /incidents/:id | None | Any signed-in user. Returns the full incident with activity history. |
| PATCH /incidents/:id/assign | `{"assignedTo":"<engineer _id>"}` | ADMIN. Returns the updated incident. A missing assignee returns 404 and an assignee who is not an approved engineer returns 400. |
| PATCH /incidents/:id/status | `{"status":"IN_PROGRESS"}`, `{"status":"RESOLVED","resolutionNotes":"Restored upstream routing"}` or `{"status":"CLOSED"}` | The assigned engineer or an ADMIN can start work or resolve. Only an ADMIN can close. Returns the updated incident. |

The path accepts the MongoDB `_id` or the public identifier `incidentId` in the format `INC-<24 hex characters>`. Incident responses include `_id`, `incidentId`, `title`, `description`, `affectedService`, `severity`, `status`, `reportedBy`, `assignedTo`, `resolutionNotes`, `resolvedAt`, `closedAt`, `createdAt` and `updatedAt`. Assignee, resolution notes and resolution timestamps start as null. Assignment requests still accept an engineer ID.

The status sequence is `OPEN → IN_PROGRESS → RESOLVED → CLOSED`. Resolution requires nonblank notes. Closed incidents are immutable. A competing write can return 409. Reload the incident before retrying. The full response includes `activityHistory`, whose entries carry `type`, `actor`, `at` and relevant status or assignee changes.

Incident and dashboard user references contain only `_id` and `name` for users who exist. This applies to the reporter, assignee, recent incident assignee, and activity actors and assignees. A null `assignedTo` or `previousAssignee` indicates no assignment. A dangling reference in either field retains its `_id` with `name: null` so clients can distinguish a missing user from an empty assignment. Other missing user references return `null`. The engineer directory remains administrator-only.

### List query

| Query parameter | Accepted values |
| --- | --- |
| search | Title words or an identifier prefix starting with `INC-`. Title search uses MongoDB text terms and accepts a quoted phrase. |
| severity | `P1`, `P2`, `P3`, `P4` |
| status | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` |
| assignedToMe | `true` restricts results to the current user. `false` applies no assignment filter. |
| page | Positive one-based page number. Defaults to 1. |
| limit | 1–100. Defaults to 20. |
| sort | `newest` (default) or `oldest` by creation date. |

The list contains incident summaries without activity history and returns `pagination` next to `data`, for example `{"page":1,"limit":20,"total":0,"totalPages":0}`.

## Dashboard

`GET /dashboard/stats` is available to any signed-in user. It takes no request body. The response data contains `total`, `open`, `inProgress`, `resolved`, `closed`, `critical`, `assignedToMe`, `recentIncidents` and `severityDistribution`. Critical means P1 across all statuses. Recent incidents include up to five entries, newest first, with `_id`, `incidentId`, `title`, `affectedService`, `severity`, `status`, `assignedTo` and `createdAt`. Severity distribution contains numeric keys `P1` through `P4`.

[OWASP guidance for custom-header CSRF protection](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#employing-custom-request-headers-for-ajaxapi)
