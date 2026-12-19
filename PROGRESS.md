# OpsFlow progress

- Integrated Mongoose, startup configuration validation, index initialization and graceful HTTP/database shutdown.
- Added engineer registration, bcrypt password storage, JWT cookies, CSRF protection, per-IP rate limits, role checks and an administrator seed command.
- Added incident creation and retrieval, admin assignment, guarded lifecycle changes, version-based concurrency checks, activity history, search, filtering, pagination and dashboard aggregation.
- Documented the frontend contract in [docs/api.md](docs/api.md).

## Run locally

From `server`, run `npm ci` and set `MONGODB_URI` and a randomly generated `JWT_SECRET` of at least 32 characters in `.env` or the process environment. Set `CLIENT_URL` to the exact frontend origin. It defaults to `http://localhost:5173` in development and must use HTTPS in production. Port 5000 is the default. See [server/.env.example](server/.env.example).

Run `npm run dev` for watch mode or `npm start`. To create an administrator, set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then run `npm run seed:admin`. Use an unused email and remove the seed password from the environment afterward.

## Verification and remaining work

- All 22 tests passed, including the eight original tests. The suite also verifies the administrator seed command, production cookie attributes and competing incident updates.
- Backend `npm audit` reported zero vulnerabilities after the test-tool updates. The lockfile passed an `npm ci` dry run.
- Integration tests start their own temporary MongoDB process and never use the application database URI. Run `npm test` from `server`. To reuse an installed binary on Windows, set `$env:MONGOMS_SYSTEM_BINARY` to the absolute path of `mongod.exe` before running the tests. Otherwise the test helper downloads a MongoDB binary.
- The backend dependency update replaces Nodemon with Node watch mode and uses a patched Vitest with Vite 7. The frontend dependencies are outside this phase.
- Local MongoDB 8.2 was used for verification. Startup with the current environment reported missing or invalid `MONGODB_URI` and `JWT_SECRET`. A deployment also needs the frontend origin and administrator seed values. Atlas connectivity was not exercised.

## Frontend

- Added responsive sign-in and engineer registration, a protected workspace, the dashboard, All Incidents, My Incidents, incident creation and details, and access-denied, not-found, and API-unavailable states.
- Dashboard totals, severity and status distributions, recent incidents, list search, filters, sorting, and pagination use the existing API. Incident detail includes the activity timeline and role-aware assignment and status actions. A conflict shows a notification and refreshes the incident.
- The Axios client sends cookies and the backend's `X-CSRF-Protection: 1` header for writes. Session restore uses `GET /auth/me`, and expired sessions redirect to sign-in. Reporter and assignee labels use names from the current session or the admin-only engineer directory when available.
- From `client`, run `npm ci` and `npm run dev -- --port 5173 --strictPort`. See [client/.env.example](client/.env.example) for the API base URL and [client/README.md](client/README.md) for local configuration.

## Frontend verification

- ESLint and the Vite 7 production build passed. The frontend dependency audit reported zero vulnerabilities. All 22 existing backend tests passed in the initial frontend verification.
- The live health endpoint and Chrome browser smoke tests passed against a temporary MongoDB instance. Chrome covered registration, validation, invalid and valid login, session restore and expiry, logout, incident creation and activity, search, severity filtering, server pagination, sorting, My Incidents, mobile navigation and 375px page width, and the access-denied and not-found routes.
- The default local MongoDB connection attempt failed at connection or index initialization. Live verification used a temporary MongoDB instance. An existing configured deployment still needs a working MongoDB connection.
- With an existing administrator, verify assignment and reassignment in the browser. As the assigned engineer, start progress and resolve with notes. As the administrator, close the incident and use two tabs to verify stale updates refresh the details. The backend tests exercised the authorization and concurrent-update rules.

## Activity timeline actor fix

- Incident details and assignment and status responses include only actor IDs and names. The timeline resolves legacy IDs when possible, keeps the current user's `(you)` label and displays `Unknown user` for missing or unresolvable actors.
- All 24 backend tests passed, including regressions for engineer visibility of the assigning administrator's name, the exact actor field set, directory permissions, and missing actors. Frontend ESLint, production build and actor-label assertions passed.

## Account approval and session security

- Public registrations await review in the administrator-only User Management page. Approved engineers can sign in and receive incident assignments. Legacy accounts without a status are blocked from protected resources until reviewed or explicitly migrated.
- Logout invalidates all sessions for the current account. Login limits apply per IP and per normalized email, with automatic expiry and in-memory state scoped to one server process. CORS grants browser access only to the configured origin.

### Review and migrate trusted demo accounts

Run from `server`, with the intended database already configured. Replace these example addresses with the exact, verified accounts you intend to preserve, including your existing administrator. Review the dry-run counts before applying.

```powershell
npm.cmd run migrate:approved-users -- admin@example.com engineer@example.com
npm.cmd run migrate:approved-users -- --apply admin@example.com engineer@example.com
```

The dry run writes no data. Apply only approves allowlisted legacy accounts that lack a status. It leaves other records, roles and passwords as they are and refuses an allowlist with missing or ineligible entries. Restart the API and sign in again after rollout. The existing application database was not accessed for migration during verification.

### Verification

- All 32 backend tests passed using temporary MongoDB, including the dry-run and apply migration, approval and rejection, JWT expiry and logout invalidation, login limits, CORS, startup validation, reassignment permissions and blank resolution notes.
- Frontend ESLint and the Vite 7 production build passed. Both dependency audits reported zero vulnerabilities.
- Chrome smoke testing against a separate temporary database covered pending registration and sign-in denial, administrator approval and rejection, the engineer route guard, incident creation, assignment, activity actor labels and engineer resolution.

## Incident user display names

- Dashboard recent incidents, All Incidents, My Incidents, incident details and activity history use batched user references limited to `_id` and `name`. The administrator-only engineer directory is fetched only for assignment selection.
- Reporter, assignee and activity labels preserve `(you)`, show `Unassigned` for empty assignments and show `Unknown user` for deleted or unresolvable references.
- All 34 backend tests passed against temporary MongoDB, including reference shapes, directory permissions, missing users and fixed lookup counts. The three frontend reference tests, ESLint and the Vite 7 production build passed.

## Demonstration data

From `server`, run `npm.cmd run seed:demo` after configuring:

- `NODE_ENV=development` and a loopback `MONGODB_URI` with the explicit name of your development database, such as `mongodb://127.0.0.1:27017/opsflow`.
- `DEMO_ADMIN_EMAIL` and `DEMO_ENGINEER_EMAIL` for the approved administrator and engineer to reuse. Optionally set `DEMO_SECOND_ENGINEER_EMAIL` to distribute assignments across two engineers.
- For any configured email that does not already exist, also set its matching `_NAME` and `_PASSWORD` variables, for example `DEMO_ENGINEER_NAME` and `DEMO_ENGINEER_PASSWORD`. Use the normal registration password requirements. Put passwords in your local environment or untracked `.env`.

The command inserts 15 incidents with all four severities and statuses, including dated assignments, resolutions and closures. Explicitly configured new demo accounts start approved. Repeat runs keep existing incident edits and account passwords. Pending and rejected accounts are refused. The command rejects non-development environments, remote MongoDB hosts and MongoDB system databases. It was not run against the existing application database.

All 37 backend tests passed. The isolated seed test inserted 15 incidents on the first run and zero on the repeat, preserved an edited incident and the existing credentials, and verified lifecycle history, dashboard totals, filtering and pagination.
