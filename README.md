# OpsFlow — Incident Management and Resolution Platform

OpsFlow is a MERN application for reporting service incidents, assigning ownership, and tracking work through resolution and closure. It was built for the **Software Developer Internship assessment at Frigga Cloud**.

![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react)
![Express 5](https://img.shields.io/badge/Express-5-303030?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-database-00684A?logo=mongodb)
![Vite 7](https://img.shields.io/badge/Vite-7-646CFF?logo=vite)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-087EA4?logo=tailwindcss)

[Setup](#installation-and-setup) · [Screenshots](#application-screenshots) · [Architecture](#application-architecture) · [API](#api-documentation) · [Testing](#testing-and-verification) · [AI-assisted development](#ai-assisted-development-experience)

![Administrator dashboard with incident totals, severity and status distributions, and recent incidents](docs/screenshots/dashboard.png)

*Administrator dashboard. All screenshots use synthetic demonstration accounts and 15 seeded incidents in an isolated MongoDB database.*

## Problem statement

When reports arrive through chat, email, or informal handoffs, responders can lose track of the affected service, current owner, and work already done. Inconsistent severity labels make triage harder, and fragmented resolution notes make it difficult to reconstruct what happened.

OpsFlow gives the team one workspace to report impact, assign an engineer, track status, and document recovery. The dashboard summarizes active and historical incidents, and each incident has an activity timeline that records responsibility and state changes.

## Key features

- **Account access** — JWT sign-in, administrator and engineer roles, and administrator approval for new engineer accounts.
- **Incident operations** — Report an affected service, classify severity from P1 to P4, assign or reassign an approved engineer, and record resolution notes before closure.
- **Incident history** — See who reported, assigned, or changed an incident and when. The client refreshes incident details after a concurrent-write conflict.
- **Search and triage** — Search title terms or an incident ID prefix, filter by severity and status, sort by creation date, and page through results. **My Incidents** filters to the signed-in assignee.
- **Dashboard and responsive UI** — Track status and severity distributions, personal assignment counts, and the five most recent incidents. The React workspace supports desktop and mobile layouts.

## Application screenshots

<details>
<summary>Authentication and engineer approval</summary>

![Sign-in page with empty email and password fields](docs/screenshots/login.png)

*Sign in with an approved account.*

![Engineer registration page with name, email, password, and confirmation fields](docs/screenshots/register.png)

*New engineer registrations wait for an administrator's decision.*

![Administrator user management page showing two pending accounts and Approve and Reject actions](docs/screenshots/user-management.png)

*Administrators review account requests from the User Management page.*

</details>

<details>
<summary>Incident reporting and resolution</summary>

![All Incidents with search, severity and status filters, creation-date sorting, and page controls](docs/screenshots/incidents.png)

*Search and triage incidents in the paginated workspace.*

![Incident creation form with affected service, severity, description, and required-field guidance](docs/screenshots/create-incident.png)

*Report a service disruption and describe its impact.*

![Closed incident showing description, resolution notes, assignee, timestamps, and the activity timeline](docs/screenshots/incident-details.png)

*Review an incident from initial report through closure.*

</details>

<details>
<summary>Engineer workspace</summary>

![Engineer dashboard showing the assigned-to-me count and recent incidents with the current assignee marked](docs/screenshots/engineer-dashboard.png)

*Engineers see their assignment count and role-specific navigation.*

</details>

### Application Screenshots

[View all 8 application screenshots](docs/screenshots/)

## Technology stack

| Area | Technologies and purpose |
| --- | --- |
| Frontend | React 19 for components and context, React Router DOM for navigation and route guards, Axios for credentialed REST requests, Tailwind CSS 4 and CSS for styling, Lucide React for icons |
| Backend | Node.js and Express 5 for the REST API, dotenv for environment configuration, Morgan for development request logs, Zod for request and startup validation |
| Database | MongoDB for persistence and dashboard aggregation, Mongoose for schemas, indexing, population, and optimistic concurrency |
| Security | bcrypt for password hashing, jsonwebtoken for signed sessions, cookie-parser for incoming cookies, CORS for origin policy, Helmet for headers, express-rate-limit for login and registration limits |
| Testing | Vitest, Supertest, and mongodb-memory-server-core for API integration tests, plus Node's built-in test runner for frontend reference formatting and action rules |
| Tooling | Vite 7 for development and production builds, ESLint for frontend checks, npm lockfiles for reproducible installs, Node watch mode for the API |

## Application architecture

OpsFlow uses a **modular monolith** with one Express API and one MongoDB database. The React client runs separately and communicates with the API over HTTP.

```mermaid
flowchart LR
    UI["React Frontend"] --> API["Axios API Client"]
    API --> Routes["Express Routes"]
    Routes --> MW["Middleware"]
    MW --> Controllers["Controllers"]
    Controllers --> Services["Services"]
    Services --> Models["Mongoose Models"]
    Models --> DB[("MongoDB")]
```

Routes bind endpoints to middleware and handlers. Global middleware handles headers, CORS, and parsing. Route middleware handles sessions, authorization, CSRF, throttling, and request validation as applicable. Controllers shape JSON responses, services own workflow and query logic, and models enforce the persistence schema. The client uses a shared Axios instance and centralized authentication state.

## Database design

```mermaid
erDiagram
    USER ||--o{ INCIDENT : reports
    USER o|--o{ INCIDENT : assigned_to
    INCIDENT ||--o{ ACTIVITY_ENTRY : embeds
    USER ||--o{ ACTIVITY_ENTRY : acts_in
    USER o|--o{ ACTIVITY_ENTRY : previous_assignee
    USER o|--o{ ACTIVITY_ENTRY : new_assignee

    USER {
        ObjectId _id PK
        String name
        String email UK
        String passwordHash
        String role
        String status
        Number tokenVersion
        Date createdAt
        Date updatedAt
    }

    INCIDENT {
        ObjectId _id PK
        String incidentId UK
        String title
        String description
        String affectedService
        String severity
        String status
        ObjectId reportedBy FK
        ObjectId assignedTo FK
        String resolutionNotes
        Date resolvedAt
        Date closedAt
        Date createdAt
        Date updatedAt
        Array activityHistory
        Number __v
    }

    ACTIVITY_ENTRY {
        String type
        ObjectId actor FK
        Date at
        ObjectId previousAssignee FK
        ObjectId assignee FK
        String previousStatus
        String status
    }
```

- **User** stores normalized, unique email, role, account approval status, and token version. Password hashes and token versions are excluded from user responses.
- **Incident** stores the required reporter and optional engineer assignment as user references. The immutable public `incidentId` and MongoDB `_id` both identify an incident. The Mongoose version key `__v` is internal.
- **Activity entries** are embedded subdocuments without their own IDs. They record creation, assignment, and status transitions. Assignee and status fields are populated as applicable to the event type.
- **Indexes** enforce unique email and incident IDs. The title has a text index. Compound indexes support ordered listing by creation time and targeted queries by status, severity, and assignee.
- **User references in responses** are resolved in batches and limited to `_id` and `name`. A missing account displays as **Unknown user**, an empty assignment displays as **Unassigned**, and the signed-in user's name gains a **(you)** label.

## Role-based access control

The API enforces permissions independently of the client. A pending or rejected account with valid credentials receives HTTP 403 on sign-in and receives no session.

| Permission | Administrator | Approved Engineer | Pending Engineer |
| --- | --- | --- | --- |
| Sign in and access protected workspace routes | Yes | Yes | No |
| View the dashboard, incidents, and activity history | Yes | Yes | No |
| Create an incident | Yes | Yes | No |
| View approved engineer directory or pending review queue | Yes | No | No |
| Approve or reject pending engineers | Yes | No | No |
| Assign or reassign a mutable incident to an approved engineer | Yes | No | No |
| Start work or resolve an incident | Yes | Only when assigned | No |
| Close a resolved incident | Yes | No | No |

## Incident lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN : Report incident
    OPEN --> IN_PROGRESS : Start work
    IN_PROGRESS --> RESOLVED : Add resolution notes
    RESOLVED --> CLOSED : Administrator closes
```

An administrator or the assigned engineer can start work and resolve an incident. Resolution requires nonblank notes. A closed incident is immutable. A competing write returns HTTP 409 so the client can reload the latest record.

| Severity | Label | Example interpretation |
| --- | --- | --- |
| P1 | Critical | A core service is unavailable |
| P2 | High | A major feature is severely degraded |
| P3 | Medium | A limited disruption affects some requests or users |
| P4 | Low | A minor operational issue has limited impact |

## Project structure

```text
OpsFlow/
├── client/
│   ├── src/
│   │   ├── api/                    Axios client and API calls
│   │   ├── components/             Forms, tables, layout, and dashboard UI
│   │   ├── context/, hooks/        Session state and request handling
│   │   └── layouts/, pages/, routes/ Screens and route guards
│   └── tests/                      Frontend reference and action tests
├── server/
│   ├── src/
│   │   ├── config/                 Environment and database startup
│   │   ├── routes/, middleware/    API routing and request guards
│   │   ├── validators/             Zod request schemas
│   │   ├── controllers/, services/ Request handling and business rules
│   │   └── models/                 Mongoose schemas and indexes
│   └── tests/                      API and isolated seed tests
├── docs/
│   ├── api.md
│   └── screenshots/
└── PROGRESS.md
```

## Installation and setup

Use **Git, Node.js 22.13+ (22.x), npm, and a running local MongoDB instance**. If MongoDB was installed as a Windows service, check that it is running with `Get-Service MongoDB`. The verification below used Node.js 22.19.0. Run these commands in Windows PowerShell from the repository root after cloning.

### 1. Clone and install

```powershell
git clone https://github.com/SaiMane2005/OpsFlow.git
Set-Location OpsFlow
npm.cmd --prefix server ci
npm.cmd --prefix client ci
if (-not (Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
if (-not (Test-Path client/.env)) { Copy-Item client/.env.example client/.env }
```

### 2. Configure the environment

Use the [server template](server/.env.example) and [client template](client/.env.example). The local MongoDB URI below assumes an instance listening on the loopback interface. Use the URI for your own development database if it differs.

| File | Variable | Local example or purpose |
| --- | --- | --- |
| `server/.env` | `MONGODB_URI` | `mongodb://127.0.0.1:27017/opsflow` |
| `server/.env` | `JWT_SECRET` | Required by the API and administrator seed. Generate a private value with the command below. |
| `server/.env` | `NODE_ENV`, `PORT` | `development`, `5000` |
| `server/.env` | `CLIENT_URL` | `http://localhost:5173`, the exact frontend origin |
| `server/.env` | `TRUST_PROXY_HOPS` | `0` for direct local access |
| `client/.env` | `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` |

Generate a 32-byte random secret into the current PowerShell session without printing it. Use this terminal for the server commands below, or set the value privately in the untracked server environment file to reuse it across terminals.

```powershell
$env:JWT_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
```

### 3. Create an administrator and optionally seed demo data

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` privately for a new administrator, then run the seed below. Use a password with at least 12 characters and at most 72 UTF-8 bytes. Remove the seed password from your environment after use.

```powershell
npm.cmd --prefix server run seed:admin
```

For a populated demonstration, set `DEMO_ADMIN_EMAIL` and `DEMO_ENGINEER_EMAIL` to approved accounts. Optionally set `DEMO_SECOND_ENGINEER_EMAIL`. Supply the matching `_NAME` and `_PASSWORD` variables only for accounts you explicitly want to create. The seed requires a named loopback MongoDB database and `NODE_ENV=development`. It inserts the same 15 sample incidents only once and preserves existing edits and passwords.

```powershell
npm.cmd --prefix server run seed:demo
```

[Demo account setup](PROGRESS.md#demonstration-data) · [Legacy-account migration](PROGRESS.md#review-and-migrate-trusted-demo-accounts)

### 4. Start the application

Run the server in the configured PowerShell terminal and the client in a second terminal, both from the repository root.

```powershell
npm.cmd --prefix server run dev
```

```powershell
npm.cmd --prefix client run dev -- --port 5173 --strictPort
```

- **Frontend** — [http://localhost:5173](http://localhost:5173)
- **API base** — `http://localhost:5000/api/v1`
- **Health check** — [http://localhost:5000/api/v1/health](http://localhost:5000/api/v1/health)

For the normal engineer onboarding flow, register from the frontend, sign in separately as the administrator, and approve the request in **User Management**. The engineer can then sign in.

## API documentation

Paths are relative to `/api/v1`. “Signed in” means an approved account with a valid session.

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| GET | `/health` | Check API availability | Public |
| POST | `/auth/register` | Register a pending engineer | Public |
| POST | `/auth/login` | Create a session for an approved account | Public |
| POST | `/auth/logout` | Clear the cookie and invalidate a valid session version | Public |
| GET | `/auth/me` | Restore the signed-in user | Signed in |
| GET | `/users` | List approved engineers for assignment | Administrator |
| GET | `/users/pending` | List engineer requests awaiting review | Administrator |
| PATCH | `/users/:id/status` | Approve or reject a pending engineer | Administrator |
| GET | `/dashboard/stats` | Get counts, severity distribution, and recent incidents | Signed in |
| GET | `/incidents` | List, search, filter, sort, and paginate incidents | Signed in |
| POST | `/incidents` | Report a new open incident | Signed in |
| GET | `/incidents/:id` | Get incident details and activity history | Signed in |
| PATCH | `/incidents/:id/assign` | Assign or reassign an approved engineer | Administrator |
| PATCH | `/incidents/:id/status` | Start, resolve, or close an incident | Administrator or assigned engineer, with closure restricted to administrators |

See [the full API contract](docs/api.md) for request fields, response formats, and error codes.

## Security implementation

- **Passwords and sessions** — bcrypt stores salted hashes. Approved accounts receive a signed, one-hour JWT in an HTTP-only, host-only, SameSite=Lax cookie. In production the cookie uses `Secure` and the `__Host-` prefix. Protected requests check the current account status and token version. Logout increments that version, invalidating all active sessions for the account.
- **Browser request controls** — The Axios client sends credentials and the `X-CSRF-Protection: 1` header on writes. The API checks the browser's Origin when present and grants credentialed CORS only to `CLIENT_URL`. Helmet sets security headers.
- **Authorization and validation** — Public registration cannot set role or approval status. Backend permission checks guard approval, assignment, and lifecycle actions. Zod validates request payloads, parameters and queries, and runtime configuration.
- **Limits and errors** — Registration is limited to 20 requests per IP per 15 minutes. Login is limited to 10 per IP per 15 minutes and five validated requests per normalized email per five minutes. JSON and URL-encoded bodies are limited to 100 KB, with a 100-parameter cap for forms. Centralized error handling returns consistent JSON and hides internal failure details.

## Testing and verification

Run from the repository root. Backend tests use an isolated temporary MongoDB instance. On Windows, an installed MongoDB binary can be selected with `$env:MONGOMS_SYSTEM_BINARY` set to the full path of `mongod.exe`. Otherwise the test dependency downloads a test binary.

| Check | Command | Result |
| --- | --- | --- |
| Backend integration and seed tests | `npm.cmd --prefix server test` | 37 passed |
| Frontend reference and action tests | `node --test client/tests/userReferences.test.js` | 3 passed |
| Frontend ESLint | `npm.cmd --prefix client run lint` | Passed |
| Frontend production build | `npm.cmd --prefix client run build` | Passed with Vite 7 |
| Dependency audits | `npm.cmd --prefix server audit` and `npm.cmd --prefix client audit` | 0 reported vulnerabilities in each audit |

Automated regressions cover malformed requests, encodings and form limits, account approval, role escalation, JWT expiry and logout, CSRF and CORS, reassignment and concurrent writes, blank resolution notes, selective user references, pagination, and repeat-safe demo seeding.

Separate Chrome smoke checks exercised sign-in, approval, incident creation, assignment, resolution, and role-aware navigation. During manual evaluation, the administrator and engineer flows were also checked in separate browser sessions. These browser checks are outside the committed automated test suite. See [verification history](PROGRESS.md).

## AI-assisted development experience

The **CodeZero VS Code Extension** was used with **OpenAI Codex** as its provider. The **standalone Codex CLI** was used extensively for implementation, integration, and testing. **ChatGPT** assisted with planning, explanations, and development guidance. The activities below distinguish CodeZero's review and investigation from implementation and verification.

| Development challenge | CodeZero assistance | Independent verification | Final outcome |
| --- | --- | --- | --- |
| **1. Requirements and architecture** | Helped analyse the assessment requirements and propose layers, data relationships, API design, and an implementation roadmap. | Compared the proposal with the assessment requirements and reviewed dependency choices, including bcrypt, Axios, and Vitest. | Selected a maintainable MERN structure with clear responsibilities. |
| **2. Backend code review** | Reviewed Express middleware, centralized error handling, and early tests. Flagged unsupported encodings, excessive form parameters, middleware ordering, and coverage gaps. | Reviewed and applied the recommendations, then ran the eight backend tests available at that stage. | Improved error responses and added defensive regression coverage. |
| **3. Activity timeline display bug** | Traced raw user ObjectIds in an engineer's timeline to missing user reference population and front-end name resolution. | Reproduced the problem in separate administrator and engineer browser sessions. Standalone Codex CLI implemented selective reference resolution, and the corrected names were verified in the engineer interface. | Actor names now display correctly, with regression coverage and administrator-only directory access preserved. |
| **4. Security and authorization review** | Flagged immediate access for newly registered engineers, session invalidation limitations, and opportunities to strengthen login throttling. | Evaluated the recommendations and implemented them through standalone Codex CLI. The developer manually verified registration, pending approval feedback, administrator approval, and sign-in after approval. Automated tests covered additional authorization and session cases. | Added engineer approval, token-version invalidation, and per-account login limits alongside IP limits. |

## Engineering decisions

| Decision | Trade-off |
| --- | --- |
| Modular monolith | One backend deployment keeps integration and local setup straightforward. The modules share a process and a database. |
| Embedded activity history | Incident changes and their history stay together in one version-checked document. Long histories increase document size. |
| Server-side pagination | Filtered pages reduce payload size. Offset pagination can become more expensive on deep pages. |
| Selective, batched user references | Names are available where needed without exposing directory data or doing one lookup per incident. Missing accounts remain representable. |
| Optimistic concurrency | Mongoose rejects competing document writes. The client reloads so the user can review current state before retrying. |
| In-memory rate limiting | The limiter is simple to run on one API instance. Counters reset on restart and are independent across instances. |

## Known limitations

- OpsFlow has one shared workspace. Approved engineers can view the workspace's incidents, with write access governed by role and assignment.
- Logout invalidates all sessions for the account, and the one-hour session has no refresh flow.
- Production cookies require HTTPS and a same-site frontend and API. Verification used local or isolated MongoDB and does not establish a hosted deployment.
- Browser smoke checks are separate from the automated test suite. There is no committed end-to-end browser harness.

## Future improvements

Optional next steps include email notifications, SLA monitoring and incident escalation, live updates, shared rate-limit storage for multiple API instances, and multi-organization workspace isolation.

## Author

**Sai Sachin Mane**<br>
Final Year Engineering Student<br>
Vishwakarma Institute of Information Technology, Pune

[GitHub profile](https://github.com/SaiMane2005)
