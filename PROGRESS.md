# OpsFlow backend progress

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
