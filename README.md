# Rapid Rescue

Rapid Rescue is an emergency response and volunteer coordination platform. A person in trouble sends an SOS with their location; the server finds verified, available volunteers nearby with the right skills and alerts them; the first volunteer to accept is tracked live on a map with a route and ETA until the request is resolved. Administrators approve volunteers, watch every open request on a live map, and can assign, escalate or close requests.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| Backend | Node.js, Express 4 |
| Database | MongoDB with Mongoose (2dsphere geospatial indexes) |
| Real-time | Socket.IO (always on). Firebase Realtime Database for live location when configured |
| Maps and routes | Google Maps JavaScript API + Directions when a key is set. OpenStreetMap (Leaflet) + OSRM routing otherwise |
| Auth | JWT (Bearer tokens) with bcrypt-hashed passwords, role-based middleware |

## Roles

| Role | Can do |
| --- | --- |
| Help seeker | Raise an SOS with GPS or a pin on the map, track the volunteer live, call them, cancel, widen the search, rate the help |
| Volunteer | Sign up with skills and an ID proof, wait for approval, go online (shares location), get alerts for nearby emergencies, accept, navigate, mark arrived and resolved, release a request |
| Admin | Dashboard stats, live map of requests and volunteers, approve or reject volunteers (with their ID document), block users, assign or reassign a volunteer, escalate to ambulance, police or fire, close requests |

## Request lifecycle

`pending` (volunteers alerted) → `accepted` (volunteer on the way, live tracking) → `inProgress` (on scene) → `completed` (requester rates). A request can also be `cancelled` by the requester or an admin, or `escalated` by an admin. If a volunteer releases a request, it goes back to `pending` and matching runs again without them.

## Volunteer matching

When a request is created the server runs a MongoDB `$near` query on volunteer locations within `MATCH_RADIUS_METERS` (10 km by default). A volunteer is matched only if they are verified, not blocked, online, not already on a mission, have not declined this request, and have the request's skill (or no skills set, meaning "any"). Results are nearest first; each match gets a live Socket.IO alert and an in-app notification. Accepting is atomic, so only one volunteer can win a request. The requester or an admin can widen the radius.

## Quickest local run (no MongoDB install needed)

```bash
npm install
npm run build      # builds the React app once
npm run local      # uses your MongoDB if one is running, otherwise starts a built-in one
```

Open http://localhost:5000 and sign in with the demo accounts below. Data is kept in `.localdb/`.

## Run it locally (development mode)

Requirements: Node.js 18+ and MongoDB (local install or a free MongoDB Atlas cluster).

```bash
# 1. Backend
cp .env.example .env          # then set MONGODB_URI and JWT_SECRET
npm install
npm run seed:demo             # admin + demo requester + 5 demo volunteers in Bengaluru
npm run dev                   # http://localhost:5000

# 2. Frontend (second terminal)
cd frontend
cp .env.example .env          # optional: Google Maps / Firebase keys
npm install
npm run dev                   # http://localhost:8080
```

Demo logins created by `npm run seed:demo`:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@rapidrescue.app | Admin@123 (or `ADMIN_PASSWORD` in .env) |
| Help seeker | seeker@rapidrescue.app | Demo@123 |
| Volunteers | volunteer1@rapidrescue.app to volunteer5@rapidrescue.app | Demo@123 |

Change these passwords before deploying anywhere public. `npm run seed` (without `:demo`) creates only the admin.

### Production build (single server)

```bash
npm run build      # builds frontend/dist
npm start          # Express serves the API, Socket.IO and the built app on PORT
```

## Deploy on Vercel

`vercel.json` deploys the React app as static files and the Express API as one serverless function (`api/index.js`).

1. Import the GitHub repo in Vercel (framework preset "Other"; the build settings come from `vercel.json`).
2. Set environment variables: `MONGODB_URI` (MongoDB Atlas, with network access 0.0.0.0/0), `JWT_SECRET`, and optionally `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SEED_DEMO=false` (skip demo users), `VITE_GOOGLE_MAPS_API_KEY`, `VITE_FIREBASE_*`.
3. Deploy. On first start with an empty database the admin and demo users are created automatically.

Vercel functions cannot keep Socket.IO connections open, so on Vercel the same live events are written to a short-lived MongoDB collection and the browser polls `/api/realtime/poll` every 3 seconds (`VITE_REALTIME=polling`, set by `npm run build:vercel`). Volunteer ID proofs are stored in MongoDB and served from `/api/files/:id`. Everywhere else (`npm start`, Render) Socket.IO is used as before.

## Turning on Google Maps and Firebase

Both are optional; the app works without them.

- **Google Maps:** create a key in Google Cloud with *Maps JavaScript API* and *Directions API* enabled and billing on, then set `VITE_GOOGLE_MAPS_API_KEY` (and optionally `VITE_GOOGLE_MAPS_MAP_ID`) in `frontend/.env`. Maps, markers and routes switch to Google automatically.
- **Firebase Realtime Database:** create a Firebase project with a Realtime Database and fill the `VITE_FIREBASE_*` values in `frontend/.env`. Volunteers on a mission then also write their position to `liveLocations/{requestId}`, and the requester's tracking page listens there. Socket.IO keeps running, so the server still stores positions for matching. Example rules for a demo (tighten with Firebase Auth for production):

```json
{ "rules": { "liveLocations": { "$requestId": { ".read": true, ".write": true } } } }
```

## API

All routes are under `/api` and return JSON. Send `Authorization: Bearer <token>` except for register and login.

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| POST | /auth/register | public | Create help seeker or volunteer (multipart, `idProof` file for volunteers) |
| POST | /auth/login | public | `{ identifier (email or phone), password }` → token |
| GET | /auth/me | any | Current user |
| PUT | /users/me | any | Update name, phone, emergency contacts, skills, password |
| PUT | /users/me/location | any | Save position |
| PUT | /users/me/availability | volunteer | Go online or offline (with position) |
| GET | /users/me/stats | any | Personal stats |
| GET | /users/me/notifications | any | Latest notifications and unread count |
| PUT | /users/me/notifications/read | any | Mark all read |
| POST | /requests | help seeker | Raise an SOS (runs matching) |
| GET | /requests/mine | any | My requests |
| GET | /requests/nearby | verified volunteer | Open requests near me, nearest first |
| GET | /requests/active | volunteer | My current mission |
| GET | /requests/history | volunteer | My past missions |
| GET | /requests/:id | requester, assigned volunteer, admin | One request |
| POST | /requests/:id/accept | verified volunteer | Take a request (atomic) |
| POST | /requests/:id/decline | volunteer | Hide it from my feed |
| POST | /requests/:id/arrive | assigned volunteer | On scene |
| POST | /requests/:id/complete | assigned volunteer, admin | Resolve |
| POST | /requests/:id/release | assigned volunteer | Give it back to the pool |
| POST | /requests/:id/cancel | requester, admin | Cancel |
| POST | /requests/:id/rematch | requester, admin | Widen the search radius |
| POST | /requests/:id/feedback | requester | Rate 1 to 5 |
| GET | /admin/stats | admin | Platform stats |
| GET | /admin/users | admin | Users (filter by role, status, search) |
| GET | /admin/volunteers/live | admin | Volunteer positions |
| POST | /admin/users/:id/verify | admin | Approve or reject a volunteer |
| POST | /admin/users/:id/block | admin | Block or unblock |
| GET | /admin/requests | admin | All requests (filter by status, type) |
| POST | /admin/requests/:id/assign | admin | Assign a volunteer |
| POST | /admin/requests/:id/escalate | admin | Escalate to ambulance, police, fire or hospital |
| POST | /admin/requests/:id/rematch | admin | Widen the search |

Socket.IO (JWT in `auth.token`): server emits `request:new`, `request:created`, `request:updated`, `request:taken`, `volunteer:location`, `notification`, `account:updated`; clients emit `request:watch`, `request:unwatch`, `volunteer:location`.

## Project structure

```
server.js              Express app, routes, Socket.IO, serves frontend/dist in production
config/                Environment settings and MongoDB connection
models/                Mongoose schemas (User, EmergencyRequest, Notification, Document, Professional, Appointment)
controllers/           auth, user, request (matching and lifecycle), admin
middleware/            JWT auth + roles, validation, uploads, error handling
routes/                REST endpoints
socket/                Socket.IO auth, rooms and live location
services/              Notifications, optional AI triage (OpenAI)
scripts/seed.js        Admin and demo data
uploads/               Volunteer ID proofs (local disk)
frontend/src/lib       API client, auth context, socket, live location, geolocation hooks
frontend/src/components/map   MapView with Google Maps and Leaflet implementations
frontend/src/pages     Screens (SOS, tracking, dashboards, admin, service pages)
```

## Not yet built

Professional bookings, payments (Stripe) and pet-care bookings are still front-end pages without a backend. SMS, email and push notifications are not sent (in-app and real-time only). ID proofs are stored on the server's disk; use Cloudinary (already a dependency) on hosts without persistent storage.
