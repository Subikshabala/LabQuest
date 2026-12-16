# LabQuest

LabQuest is a practical computer-science learning simulator. Its React/Vite client presents the dashboard, lab catalogue, interactive Database Troubleshooting Lab, and learning analytics. An Express API serves scenario data, evaluates diagnoses, and stores attempts in MongoDB through Mongoose.

## Architecture

- `client/` — React 19 and Vite application. Development requests to `/api` are proxied to the API server on port 5000.
- `server/src/app.js` — Express routes, validation, and JSON error handling.
- `server/src/models/Scenario.js` — Scenario definition, diagnostic actions, and initial logs.
- `server/src/models/Attempt.js` — Evaluated diagnosis and score history.
- `server/src/data/` — Canonical scenario content and server-side scoring rules.
- `server/src/database.js` — Mongoose connection, scenario initialization, and persistence adapter.

When MongoDB is configured and reachable, scenarios and attempts are stored in MongoDB Atlas. If MongoDB is not configured or unavailable, the API continues serving built-in scenario data and evaluating submissions on the server. The client stores evaluated results in that browser's localStorage and reloads them for the dashboard and progress screens. The API itself cannot read browser localStorage, so `GET /api/progress` returns `503 DATABASE_UNAVAILABLE` while MongoDB is unavailable.

## Requirements

- Node.js 20.19+ (or 22.12+) and npm
- MongoDB Atlas cluster, database user, and network access for remote progress persistence (optional)

## Setup

1. Install backend packages:

   ```sh
   npm --prefix server install
   ```

2. For remote persistence, copy `server/.env.example` to `server/.env` and set `MONGODB_URI` to your Atlas connection string, replacing the placeholder username, password, cluster host, and database. Do not commit `server/.env`; it is ignored by Git. To use local fallback only, leave `MONGODB_URI` unset.

   ```dotenv
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/<database>?retryWrites=true&w=majority
   PORT=5000
   ```

   Ensure the Atlas network access list allows connections from the machine running LabQuest.

3. Start the API and client in separate terminals:

   ```sh
   npm --prefix server run dev
   ```

   ```sh
   npm --prefix client run dev
   ```

   Open the local URL printed by Vite. The API listens on port 5000 by default. To run the client production build use `npm --prefix client run build`; to start the API without file watching use `npm --prefix server start`.

Without `MONGODB_URI`, or when its connection fails, the API starts in local-fallback mode. Scenario browsing and server-side evaluation remain available; results persist only in that browser's localStorage. If MongoDB is configured but unreachable, startup waits for the connection timeout before continuing in fallback mode.

## API

All request and response bodies use JSON. Evaluation inputs are validated server-side; clients cannot submit their own scores.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/scenarios` | List available scenarios and their diagnostic actions. Returns built-in scenario data if MongoDB is unavailable. |
| `GET` | `/api/scenarios/:id` | Get a scenario by its slug (`database-connection-failure`). |
| `POST` | `/api/evaluate` | Validate diagnosis/actions and calculate the score on the server. Saves remotely when MongoDB is available; otherwise returns the evaluated result with `storage: "local"` for the client to save in localStorage. |
| `GET` | `/api/progress` | Return MongoDB attempts and summary statistics. Responds with `503 DATABASE_UNAVAILABLE` when MongoDB is unavailable; the client then loads localStorage progress. |
| `POST` | `/api/progress` | Validate, evaluate, and persist a new attempt; returns `503 DATABASE_UNAVAILABLE` if persistence is unavailable. |

Example evaluation request:

```json
{
  "scenarioId": "database-connection-failure",
  "diagnosis": "expired-credentials",
  "completedActions": ["server-status", "credentials", "network"]
}
```

`diagnosis` must be one of `database-down`, `expired-credentials`, `network-issue`, or `connection-pool`. `completedActions` accepts unique IDs from `server-status`, `credentials`, `network`, and `restart`. Invalid inputs return `400 VALIDATION_ERROR`; unknown scenario IDs return `404 SCENARIO_NOT_FOUND`. `/api/health` reports API and database availability for diagnostics.

## Verification

```sh
npm --prefix server test
npm --prefix client run lint
npm --prefix client run build
```

The default server tests exercise local scenario fallback, server-side evaluation, and unavailable-progress behavior without connecting to Atlas. The client lint/build and browser workflow verify that a locally evaluated result is saved and remains visible after refresh. Atlas persistence is **unverified** unless the opt-in live test succeeds: `server/test/atlas.integration.test.js` connects to Atlas, initializes scenario records, inserts a temporary attempt, retrieves it, and deletes that attempt. It is skipped by default even if `server/.env` contains a URI; run it only when you explicitly want to test Atlas by setting `LABQUEST_RUN_ATLAS_INTEGRATION=1`.
