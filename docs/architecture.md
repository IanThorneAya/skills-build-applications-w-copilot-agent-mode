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

Record your plan here before editing code.

- Presentation tier decision: Each capability view fetches through the shared `src/api/client.ts` helper and renders four explicit states — loading (`role="status"`), empty, error (`role="alert"`), and success — so API data becomes accessible UI output.
- Logic tier decision: Keep routes thin; put input validation and business rules in `octofitService.ts` functions that throw status-bearing errors so invalid input yields deliberate 4xx responses instead of 500 cast errors.
- Data tier decision: Express invariants in the Mongoose schemas (required name/email/goal, required team name/mascot with a defaulted members array, required activity and workout fields) and keep the seed script upsert-based so it never clears existing data.
- Activity tracking approach: Validate that `userId` and `teamId` are well-formed ObjectIds referencing existing records, require a `type` and positive `minutes`, then compute `points` from minutes and default `occurredAt` to now before saving.
- Team management approach: Reject teams missing `name` or `mascot` with 400, accept an optional `members` array of existing user ids, and return created and listed teams with their members.
- Leaderboard approach: Aggregate activities grouped by team, sum `points`, join the team name, sort descending by total, and attach a 1-based `rank` to each entry.
- Workout suggestions approach: Look up the user by email (404 when unknown), find their dominant activity type, map it to a workout focus (falling back to `fitnessGoal`), and order matching workouts first with a `reason` naming the activity or focus.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — failures mean schema validation rules or seed upsert behavior do not match the data contract.
- API command: `npm run test:api --prefix octofit-tracker/backend` — failures mean an endpoint's status codes, validation, or response shape diverge from the API contract.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — failures mean a view is missing a loading, empty, error, or success state, or is not calling the expected API path.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — failures mean TypeScript type errors in the backend.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — failures mean TypeScript or Vite build errors in the frontend.
