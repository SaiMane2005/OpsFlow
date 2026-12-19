# OpsFlow API

Base path is `/api/v1`. Send JSON bodies with `Content-Type: application/json`. All endpoints return JSON. Successful resource responses use `{"success":true,"data":...}`. Errors use `{"success":false,"message":"..."}`. Health and logout return a message in place of data.

## Sessions and permissions

Set `credentials: "include"` in browser requests. Add `X-CSRF-Protection: 1` to every POST and PATCH, including register, login and logout. Browser Origin must match `CLIENT_URL` exactly. The API sets a one-hour HTTP-only, host-only, SameSite=Lax cookie. In production it uses a Secure `__Host-` cookie over HTTPS. Serve the frontend and API on the same site so browsers can send the cookie. Logout clears the browser cookie. JWTs expire independently after one hour.

Registration and incident creation return `201`. Other successful requests return `200`. Missing or invalid authentication returns `401`. Permission and CSRF failures return `403`. Malformed or invalid input returns `400`. Missing records return `404`, state conflicts and duplicate emails return `409`, and authentication rate limits return `429`.

## Health, authentication and users

| Method and path | Request body | Access and response |
| --- | --- | --- |
| GET /health | None | Public. Message `OpsFlow API is running`. |
| POST /auth/register | `{"name":"Jane Smith","email":"jane@example.com","password":"<password>"}` | Public. Creates an ENGINEER, sets the session cookie and returns the user. Passwords must be at least 12 characters and at most 72 UTF-8 bytes. |
| POST /auth/login | `{"email":"jane@example.com","password":"<password>"}` | Public. Sets the session cookie and returns the user. Invalid credentials return 401. Limited to 10 attempts per IP per 15 minutes per process. |
| POST /auth/logout | None | Public and idempotent. Clears the cookie and returns message `Logged out`. |
| GET /auth/me | None | Signed-in user. Returns the current user. |
| GET /users | None | ADMIN. Returns an array of engineers ordered by name for the assignment picker. |

User objects include `_id`, `name`, `email`, `role`, `createdAt` and `updatedAt`. Registration is limited to 20 requests per IP per 15 minutes per process. Existing accounts cannot be promoted through registration or seeding.

## Incidents

| Method and path | Request body | Access and response |
| --- | --- | --- |
| POST /incidents | `{"title":"Gateway unavailable","description":"Requests are timing out","affectedService":"Gateway","severity":"P1"}` | Any signed-in user. Returns the new OPEN incident and its creation activity. |
| GET /incidents | None | Any signed-in user. Returns a paginated incident array. |
| GET /incidents/:id | None | Any signed-in user. Returns the full incident with activity history. |
| PATCH /incidents/:id/assign | `{"assignedTo":"<engineer _id>"}` | ADMIN. Returns the updated incident. A missing assignee returns 404 and an existing non-engineer returns 400. |
| PATCH /incidents/:id/status | `{"status":"IN_PROGRESS"}`, `{"status":"RESOLVED","resolutionNotes":"Restored upstream routing"}` or `{"status":"CLOSED"}` | The assigned engineer or an ADMIN can start work or resolve. Only an ADMIN can close. Returns the updated incident. |

The path accepts the MongoDB `_id` or the public identifier `incidentId` in the format `INC-<24 hex characters>`. Incident responses include `_id`, `incidentId`, `title`, `description`, `affectedService`, `severity`, `status`, `reportedBy`, `assignedTo`, `resolutionNotes`, `resolvedAt`, `closedAt`, `createdAt` and `updatedAt`. User references are MongoDB IDs. Assignee, resolution notes and resolution timestamps start as null.

The status sequence is `OPEN → IN_PROGRESS → RESOLVED → CLOSED`. Resolution requires nonblank notes. Closed incidents are immutable. A competing write can return 409. Reload the incident before retrying. The full response includes `activityHistory`, whose entries carry `type`, `actor`, `at` and relevant status or assignee changes.

Incident details and successful assignment or status updates return each activity `actor` as an object containing only `_id` and `name`, or `null` when the referenced user no longer exists. Incident creation returns the actor ID in its initial activity entry. The engineer directory remains administrator-only.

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
