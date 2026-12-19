# OpsFlow frontend

Start the API on `http://localhost:5000` first. See [the project setup](../PROGRESS.md) for backend configuration.

From `client`, run `npm ci` and `npm run dev -- --port 5173 --strictPort`. Open `http://localhost:5173`. The default API base is `http://localhost:5000/api/v1`. To change it, copy [.env.example](.env.example) to `.env` and set `VITE_API_BASE_URL`. Set the backend's `CLIENT_URL` to the exact frontend origin and use the same site for the frontend and API so the browser can send the session cookie.

Run `npm run lint` and `npm run build` to verify the client locally. The [API reference](../docs/api.md) documents the session, permissions, and incident lifecycle.
