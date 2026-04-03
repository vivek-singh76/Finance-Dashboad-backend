# Finance Dashboard Backend

A small JavaScript backend for a finance dashboard system with:

- user and role management
- financial record CRUD and filtering
- dashboard summary analytics
- role-based access control
- input validation and structured errors
- MongoDB persistence
- a built-in frontend test dashboard

## Stack

- Node.js
- Express
- JavaScript
- MongoDB via the official `mongodb` driver
- Zod validation



### Framework choice

We chose Express 5 for the backend because the project needed a small, readable HTTP layer without a lot of framework ceremony. That let us keep routing, middleware, validation, and error handling explicit in plain JavaScript.

Trade-off:

- Express keeps the learning curve low and works well for a small service, but it gives us fewer built-in architectural guardrails than a more opinionated framework such as NestJS.

### Frontend approach

The built-in dashboard in `public/` uses plain HTML, CSS, and JavaScript. The goal was to have a lightweight API exercise surface that can be served directly by the backend and makes role-based behavior easy to test.

Trade-off:

- This keeps the project simple and dependency-light, but it would become harder to scale if the frontend grew into a larger product with more shared state and UI complexity.

### Database choice

We chose MongoDB because the project now benefits from a document database that is easy to run locally and closer to what many full-stack JavaScript teams use in production. Using the official `mongodb` driver also keeps the data layer explicit while still letting us persist real seeded data and query summaries from a live database.

Trade-off:

- MongoDB gives us more deployment flexibility than SQLite, but it adds operational overhead because a MongoDB server must be available during local development and testing.

### Authentication and authorization

Authorization is role-based and enforced in middleware using `viewer`, `analyst`, and `admin` roles. Authentication is intentionally lightweight: the main API reads the acting user from the `x-user-id` header, and there is a demo-only `/auth/admin-login` route that returns the seeded admin user when the hardcoded credentials succeed.

Trade-off:

- This made it easy to focus on API behavior, access control, and testing, but it is not production-grade authentication. A real deployment should replace it with proper password hashing, session or token issuance, credential storage, and audit-friendly login flows.

### Project architecture

The backend follows a small layered structure:

- `src/app.js` wires the Express app, static frontend, and global error handling.
- `src/middleware/` contains authentication, authorization, and Zod-based request validation.
- `src/routes/` maps HTTP endpoints to use cases.
- `src/services/` owns business logic and database interaction.
- `src/db.js` manages the MongoDB connection, initializes indexes, and seeds default data.

This separation keeps HTTP concerns out of most business logic and makes the code easier to extend endpoint by endpoint.

Trade-off:

- The architecture is intentionally lightweight rather than fully abstracted. Services still talk directly to MongoDB instead of going through repositories or an ORM, which keeps the code short but couples business logic more tightly to the database driver.

### Validation and error handling

We chose Zod for request validation so the API can fail fast with consistent, structured `400` responses. Custom `HttpError` objects keep error mapping centralized and make authorization, validation, and not-found cases predictable.

Trade-off:

- Centralized validation and error handling improve consistency, but they also mean schema changes need to stay aligned with both the SQL schema and the frontend payloads.

### Testing strategy

The project includes a smoke test that boots the real app against MongoDB and verifies a few critical flows, including access control. We chose this over a larger test harness to keep the project compact while still covering the highest-risk integration path.

Trade-off:

- Smoke tests are fast and useful for confidence, but they do not replace deeper unit and edge-case coverage.

## Role Model

- `viewer`: can access dashboard summary endpoints only
- `analyst`: can read financial records and dashboard summaries
- `admin`: can manage users and perform full record CRUD

Authentication is intentionally lightweight for demo purposes. Each request includes an `x-user-id` header that identifies the acting user. This keeps the focus on backend structure and authorization behavior.

Seeded users:

- `1`: viewer (`viewer@finance.local`)
- `2`: analyst (`analyst@finance.local`)
- `3`: admin (`admin@finance.local`)

## Run

```bash
npm install
npm run dev
```

Server default:

```bash
http://localhost:3000
```

## Demo

Frontend tester:

```bash
http://localhost:3000
```

- No public deployment is configured in this repository right now.
- Local demo and API base URL: `http://localhost:3000`

The frontend is served by the same Express app. It lets you:

- switch between the seeded viewer, analyst, and admin users
- load live summary and record data from the backend
- verify access control by trying restricted actions
- create records and users through the real API
- inspect request and response payloads in the on-page API log

Optional database override:

```bash
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB_NAME=finance_dashboard
```

Use `MONGODB_URI` to point at any local or remote MongoDB instance, and `MONGODB_DB_NAME` if you want to use a different database name.

## API Docs

There is no hosted Swagger or external API documentation URL in this repository right now.

Local API base URL:

```bash
http://localhost:3000
```

## API Overview

### Health and identity

- `GET /health`
- `GET /me`

### Users

Admin only:

- `GET /users`
- `POST /users`
- `PATCH /users/:id`

Example create body:

```json
{
  "name": "Dana Manager",
  "email": "dana@finance.local",
  "role": "analyst",
  "status": "active"
}
```

### Records

Analyst and admin can list records:

- `GET /records?type=expense&category=Rent&startDate=2026-03-01&endDate=2026-04-30&page=1&limit=10`

Admin only for mutations:

- `POST /records`
- `PATCH /records/:id`
- `DELETE /records/:id`

Example record body:

```json
{
  "amount": 250.75,
  "type": "expense",
  "category": "Travel",
  "recordDate": "2026-04-02",
  "notes": "Airport taxi"
}
```

### Dashboard

Accessible to all active roles:

- `GET /dashboard/summary`
- `GET /dashboard/summary?startDate=2026-03-01&endDate=2026-04-30`

Response includes:

- total income
- total expenses
- net balance
- category-wise totals
- recent activity
- monthly trends
- weekly trends

## Error Handling

The API returns:

- `400` for validation failures or malformed JSON
- `401` for missing or invalid authentication context
- `403` for forbidden actions or inactive users
- `404` for missing routes or records
- `409` for duplicate user emails
- `500` for unexpected server errors

## Notes

- MongoDB defaults to `mongodb://127.0.0.1:27017` with database name `finance_dashboard`
- `MONGODB_URI` and `MONGODB_DB_NAME` can be used to point the app at a different MongoDB environment
- Seed data is inserted only when the collections are empty
- This implementation uses real persistence, not in-memory mocks
