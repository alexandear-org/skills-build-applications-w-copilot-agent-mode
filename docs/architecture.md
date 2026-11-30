# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep each capability in its existing React component and use the shared API client for relative `/api` requests. Components own loading, empty, and accessible error states and render API data; business rules and persistence stay in the backend.
- Logic tier decision: Implement and validate behavior in the existing Express routes/services. Validate request shape and ObjectId format, verify referenced records exist before writing, and return deliberate 4xx responses for invalid or unknown input rather than leaking Mongoose cast errors as 500s.
- Data tier decision: Complete the existing Mongoose schemas with required fields, appropriate defaults, and references. Keep seed data representative and idempotent; do not remove or overwrite unrelated records.
- Activity tracking approach: Accept `userId`, `teamId`, `type`, and positive `minutes`; resolve the existing user and team, store their references, calculate points as one point per minute, and set `occurredAt` on creation. List persisted activities through the same API contract.
- Team management approach: Require a non-empty name, preserve the submitted name and mascot, and default members to an empty array. Validate any supplied member IDs and expose team members in create/list responses.
- Leaderboard approach: Sum persisted activity points per team, include teams with no activity at zero points, sort highest total first (team name as a stable tie-breaker), and assign ranks starting at 1.
- Workout suggestions approach: Find the user by email; return a 4xx if absent. Prefer workouts matching the user's fitness goal, using their most recent activity type as a fallback, and include a concise reason tied to that goal or activity. Do not add authentication.

## Test plan

Baseline run on 2026-11-30, before implementation:

- `npm run test:data --prefix octofit-tracker/backend` — **fails: 4 failed, 1 passed.** The seed/idempotence contract passes; failures identify missing required-field validation in User, Team, Activity, and Workout schemas.
- `npm run test:api --prefix octofit-tracker/backend` — **fails: 4 failed.** Activity and team creation are still stubs returning 501, leaderboard returns no entries, and workout suggestions do not select a user-specific match.
- `npm test --prefix octofit-tracker/frontend` — **fails: 15 failed.** The capability components remain placeholders and do not render API data or accessible loading, empty, and error states.
- `npm run build --prefix octofit-tracker/backend` — **passes.** TypeScript currently compiles; a later failure indicates a backend type-check issue.
- `npm run build --prefix octofit-tracker/frontend` — **passes.** TypeScript and the Vite production build currently succeed; a later failure indicates a frontend type-check or bundling issue.

After implementation, rerun the tier test commands and both builds. A failing contract test indicates the behavior or response shape for that tier is still incomplete; builds check type safety and production bundling, not runtime contract behavior.
