# Canopy

**Grow greener, together.** Canopy is a tree planting and care tracking app. It combines a public plantation dashboard with account-based tree records, GPS locations, maintenance history, and Stripe Checkout for scheduled services.

- **Live app:** https://cashton19.github.io/NavomeshHackathon/
- **API health:** https://navomeshhackathon.onrender.com/api/health
- **Frontend hosting:** GitHub Pages
- **Backend hosting:** Render
- **Database:** MongoDB Atlas
- **Payments:** Stripe Checkout

## Features

- Dashboard with global tree counts, health summaries, and care activity.
- Account registration, sign-in, and sign-out.
- Tree registration with species, planting date, status, description, and map coordinates.
- Location map and per-tree detail/history views.
- Maintenance logs for watering, fertilization, pruning, and pest control.
- Paid scheduled maintenance through Stripe Checkout.
- Responsive desktop and mobile navigation.

## Repository layout

```text
client/                 Vite frontend
  public/               Static assets and Canopy mark/favicon
  src/api/               API clients
  src/components/        Navigation and views
  .env.production        Production API base URL (not a secret)
server/                 Express API
  middleware/            Bearer-token authentication
  models/                Mongoose models
  routes/                Auth, tree, maintenance, and payment routes
  utils/                 Password and session-token utilities
```

## Run locally

Use Node.js 20 or newer and a MongoDB connection. From the repository root:

1. Create the backend environment file:

   ```sh
   cp server/.env.example server/.env
   ```

   On Windows PowerShell, use `Copy-Item server/.env.example server/.env`.

2. Set `MONGO_URI` in `server/.env` to a reachable MongoDB instance. Set `STRIPE_SECRET_KEY` to a Stripe test-mode secret if you want to try Checkout. Do not commit `server/.env` or put secret keys in the client.

3. Start the API in one terminal:

   ```sh
   cd server
   npm ci
   npm run dev
   ```

   The API defaults to `http://localhost:5000`. It connects to MongoDB before listening.

4. Start the frontend in another terminal:

   ```sh
   cd client
   npm ci
   npm run dev
   ```

   Open the Vite URL, normally `http://localhost:5173/NavomeshHackathon/`. The Vite development server proxies `/api` requests to `http://localhost:5000`.

The frontend production API URL is in `client/.env.production`. Local Vite development uses its proxy by default and does not need that production URL.

## Environment variables

### Backend (`server/.env` and Render)

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port. Render supplies this automatically; local default is `5000`. |
| `MONGO_URI` | MongoDB connection string. The server also accepts `MONGODB_URI` as a fallback. |
| `STRIPE_SECRET_KEY` | Server-only Stripe secret key. Use `sk_test_...` while testing and a live key only when ready to accept real payments. |
| `CLIENT_URL` | Frontend base URL used for Checkout cancellation and return redirects. |
| `API_PUBLIC_URL` | Public HTTPS base URL of the API; Stripe returns to `/api/payments/return`. |

Do not commit credentials. For Atlas, create a database user and allow the Render service's outbound IP ranges in the Atlas IP access list.

### Frontend

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API origin embedded into the production build. It is set in `client/.env.production`; it must contain a public API URL and must never contain a secret. |

## API reference

All JSON routes are under `/api`. Protected routes require `Authorization: Bearer <session-token>`.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | No | API and MongoDB health (`dbConnected`). |
| `POST` | `/auth/register` | No | Create an account and return a session token. Body: `{ "name", "email", "password" }`. |
| `POST` | `/auth/login` | No | Authenticate and return a session token. Body: `{ "email", "password" }`. |
| `GET` | `/auth/me` | Yes | Return the current user. |
| `POST` | `/auth/logout` | Optional | Revoke the current session if a bearer token is supplied. |
| `GET` | `/trees` | No | Public tree data for dashboard aggregation. |
| `GET` | `/trees/mine` | Yes | Trees belonging to the signed-in user. |
| `POST` | `/trees` | Yes | Add a tree. Requires species, planted date, location name, and `{ "coordinates": { "lat", "lng" } }`; status may be `alive`, `needs-care`, or `dead`. |
| `PATCH` | `/trees/:id` | Yes | Update a tree's status. |
| `GET` | `/maintenance` | No | Public maintenance data for dashboard aggregation. |
| `GET` | `/maintenance/mine` | Yes | Maintenance records belonging to the signed-in user. |
| `POST` | `/maintenance` | Yes | Add a completed maintenance log. Requires `treeId`, `activityType`, and `maintenanceDate`; optional `notes`. |
| `POST` | `/payments/create-checkout-session` | Yes | Create a Stripe Checkout session for a scheduled maintenance booking. |
| `GET` | `/payments/return` | No (Stripe redirect) | Retrieve the Stripe session, persist paid status, then redirect to the app. |
| `GET` | `/payments/verify-session?session_id=...` | Yes | Retrieve and verify the session for the signed-in user. |

The four maintenance activity IDs are `watering`, `fertilization`, `pruning`, and `pest-control`. The server sets Checkout prices in USD: $10, $18, $22, and $25 respectively; it does not trust a client-submitted total.

Example Checkout request:

```json
{
  "treeId": "<owned MongoDB tree id>",
  "activityTypes": ["watering", "pruning"],
  "scheduledDate": "2026-12-31",
  "notes": "Please check the young branches."
}
```

The response contains `{ "url": "<Stripe Checkout URL>", "sessionId": "<Checkout Session ID>" }`. The client redirects to `url`.

## Authentication and data

- Passwords are stored as salted scrypt hashes, never as plaintext.
- The client stores the bearer session locally. The server stores only a SHA-256 hash of each session token; sessions expire after seven days.
- Trees and maintenance records are scoped to their owner on authenticated routes.
- The unauthenticated `GET /api/trees` and `GET /api/maintenance` routes return selected global fields for dashboard aggregation.
- A demo account with 12 trees and 96 maintenance logs has been seeded in the live database. Its credentials are shared separately; passwords are intentionally not stored in this repository.

### MongoDB records

| Model | Main fields |
| --- | --- |
| `User` | `name`, `email`, `passwordHash` |
| `Session` | `userId`, `tokenHash`, `expiresAt` |
| `Tree` | `userId`, `species`, `plantedDate`, `locationName`, `coordinates`, `status`, `description` |
| `Maintenance` | `userId`, `treeId`, `treeSpecies`, `activityType`, `maintenanceDate`, `notes`, `status`, `completed`, `paymentStatus`, `cancellable`, `amountCents`, `stripeSessionId` |

Tree status is `alive`, `needs-care`, or `dead`. Maintenance activity is one of the four IDs listed above; record status is `completed` or `scheduled`, and payment status is `none`, `pending`, or `paid`.

## Stripe Checkout flow

1. A signed-in user selects a tree, a future date, and one or more services.
2. The API checks ownership, calculates prices from its service catalog, and creates pending maintenance records.
3. The API creates a Stripe Checkout Session and returns its hosted URL.
4. Stripe redirects to `API_PUBLIC_URL/api/payments/return` with the Checkout Session ID.
5. The API retrieves the session from Stripe. When Stripe reports `payment_status: paid`, the matching records are marked paid and the user is redirected to the frontend.

For an initial test, use a Stripe test-mode key and a test card from [Stripe's testing guide](https://docs.stripe.com/testing). Checkout is hosted by Stripe; card details are not collected by this app.

## Deploy

### Backend on Render

Create a Node web service connected to the repository's `main` branch:

| Render setting | Value |
| --- | --- |
| Root Directory | `server` |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Set `MONGO_URI`, `STRIPE_SECRET_KEY`, `CLIENT_URL`, and `API_PUBLIC_URL` in the Render service environment. Set `CLIENT_URL` to `https://cashton19.github.io/NavomeshHackathon/` and `API_PUBLIC_URL` to the exact HTTPS URL Render assigns to the service. Keep database and Stripe secrets in Render's environment settings.

### Frontend on GitHub Pages

The Vite base path is `/NavomeshHackathon/`. `client/.env.production` supplies the Render API origin at build time. To rebuild and publish from the `client` directory:

```sh
npm run deploy
```

This runs the production build and publishes `dist/` to the `gh-pages` branch. After changing the Render service URL, update `VITE_API_BASE_URL` in `client/.env.production` and redeploy.

## Manual smoke check

1. Open `/api/health` on the Render service and confirm `status` is `ok` and `dbConnected` is `true`.
2. Open the GitHub Pages site, register or sign in, then register a tree and add a maintenance log.
3. For Checkout, configure a Stripe test key in Render, create a scheduled booking, complete it with a Stripe test card, and confirm the app returns with payment status updated.

