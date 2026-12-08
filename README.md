# SwiftParcel – Courier Booking & Tracking System

React (Vite) + Node.js/Express + MongoDB/Mongoose. Customers book and track parcels; agents move parcels through the delivery flow and mark hubs on/offline.

## 1. Setup

Requirements: Node 18+, MongoDB running locally (or an Atlas URI).

```bash
# Backend
cd backend
npm install
cp .env.example .env        # then edit JWT_SECRET (and MONGO_URI if needed)
npm run seed                # 3 hubs + demo customer, 3 parcels, agent + admin
npm run dev                 # http://localhost:5000

# Frontend (new terminal)
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api/v1
npm run dev                 # http://localhost:5173
```

The seed creates `customer@swiftparcel.com` with the local demo password `Customer@123`, plus agent and admin accounts at `agent@swiftparcel.com` and `admin@swiftparcel.com`. Set `SEED_AGENT_PASSWORD` and `SEED_ADMIN_PASSWORD` in `backend/.env` before seeding to choose local demo passwords. If omitted, the seed generates random passwords and prints them once when creating or rotating the accounts. The seed also creates three customer sample parcels. Public registration always creates a `customer`, even if a role is included in the request. Re-running the seed does not delete other parcels or customers.

Secrets live in `.env` files, which are git-ignored. Only `.env.example` is committed.

## 2. Folder structure

```
backend/   config/ controllers/ events/ middleware/ models/ routes/ utils/ scripts/ postman/ seed.js app.js server.js
frontend/  src/{components,context,pages,utils}  (role-based customer, agent, admin dashboards plus parcel flows)
docs/      evidence-run.txt, evidence-api-tests.txt
```

## 3. API (`/api/v1`)

| Method | Path | Access | Success | Notes |
|---|---|---|---|---|
| POST | `/auth/register` | public | 201 | role always `customer`; 409 duplicate email |
| POST | `/auth/login` | public | 200 | JWT, 1-hour expiry; 401 on bad credentials |
| GET | `/hubs` | authenticated | 200 | cached 60 s, `X-Cache: HIT/MISS` |
| PATCH | `/hubs/:id` | agent | 200 | clears hub cache; 403/404/400 |
| POST | `/parcels` | customer | 201 | server-side charge; 400 invalid, 422 non-operational hub |
| GET | `/parcels/my` | customer | 200 | newest first, hub populated |
| GET | `/parcels` | agent | 200 | all parcels with customer and hub details |
| PATCH | `/parcels/:id/cancel` | owning customer | 200 | 403 non-owner, 409 if not `booked` |
| PATCH | `/parcels/:id/status` | agent only | 200 | one step forward only, else 409 |
| GET | `/admin/dashboard` | admin | 200 | customers, agents, hubs, and parcels |

All dashboard APIs require a signed JWT and check the current database role. Customer, agent, and admin sign-ins use the same login form and route to their own dashboards. Only agents can advance delivery status, list the agent parcel queue, or manage hub availability; the admin dashboard is read-only.

Charge: `round((50 + 20 × weightKg) × (express ? 1.5 : 1))`. The frontend shows it as a render-time derived value; the server recomputes it and ignores any client-sent charge.

## 4. Testing evidence (all produced by actually running the code)

Environment: MongoDB 8.3.7 (conda-forge build) and Node 22 in a Linux sandbox; client and server on the same machine.

### 4.1 Automated API checks
Run `node scripts/apiTests.js` from `backend` with the server running and the same `SEED_AGENT_PASSWORD` / `SEED_ADMIN_PASSWORD` values used by `npm run seed`. The script covers role rules, status transitions, validation, ownership, cache behavior, and customer, agent, and admin endpoints. A Postman collection with the earlier API flows is in `backend/postman/SwiftParcel.postman_collection.json`.

### 4.2 Bundle size before / after lazy loading (`vite build`)

| | Main JS | gzip | Separate chunk |
|---|---|---|---|
| Before (static `import AgentPanel`) | 177.94 kB | 57.67 kB | none |
| After (`React.lazy`) | 176.89 kB | 57.65 kB | `AgentPanel-*.js` 2.22 kB (1.00 kB gzip) |

Honest reading: the main bundle only shrank by ~1 kB because AgentPanel is small. The mechanism works (it is now its own chunk, fetched only for agents), but the saving here is tiny. It grows in value as the panel gets heavier (charts, tables).

### 4.3 Slow 3G DevTools evidence – **not captured by me**
I have no browser in this environment, so I could not record DevTools screenshots. To collect it (5 minutes):
1. `cd frontend && npm run build && npm run preview`, open the URL in Chrome.
2. DevTools → Network → throttling **Slow 3G**, tick **Disable cache**, hard reload on `/`: note the JS requests and sizes. `AgentPanel-*.js` must NOT be listed.
3. Log in as the agent: the `AgentPanel-*.js` request now appears (this is the separate-chunk evidence). Screenshot both.

| Page / state | JS requests | Transferred | Load time (fill in) |
|---|---|---|---|
| `/` as logged-out user | main only | | |
| `/agent` after login | main + AgentPanel chunk | | |

### 4.4 Cache timings (`npm run measure:cache`, GET `/hubs`)
A hub PATCH before each MISS clears the cache.

| Run | MISS (ms) | HIT (ms) |
|---|---|---|
| 1 | 6.81 | 1.59 |
| 2 | 2.63 | 1.36 |
| 3 | 2.59 | 1.33 |
| **Average** | **4.01** | **1.43** |

The first MISS includes one-off warm-up cost. Three hubs on localhost is a very small dataset, so the gap is small in absolute terms; it grows with data size and network distance to the database.

### 4.5 Non-blocking notification (real console output)
```
[API] 2026-12-08T08:04:17.726Z response sent for SP52770465
[Notification] 2026-12-08T08:04:17.726Z SMS job started for SP52770465
[API] 2026-12-08T08:04:17.726Z POST /api/v1/parcels -> 201 (12ms)
[Notification] 2026-12-08T08:04:19.726Z SMS sent for SP52770465 (2s simulated delay)
```
`curl` measured the booking request at 0.011 s while the "SMS" finished exactly 2 s later. The controller sends the response first, then emits `parcel.booked`; `events/notificationListener.js` handles it with a 2-second timer.

### 4.6 Database error evidence (real responses)
| Case | Response |
|---|---|
| Duplicate email (unique index) | `409 {"message":"Duplicate value: email already exists"}` |
| Schema validation (hub pincode `12ab`) | `400 {"message":"Validation failed","errors":["Pincode must be exactly 6 digits"]}` |
| Invalid ObjectId (`/parcels/123/cancel`) | `400 {"message":"Invalid _id: 123"}` |
| `validateParcel` (weight 99) | `400 ... weightKg must be a number between 0.1 and 30` |
| Malformed JSON | `400 {"message":"Request body is not valid JSON"}` |

MongoDB check: collections are exactly `Customer, Hub, Parcel`; Parcel indexes are `_id`, `trackingId` (unique) and `{customerId:1, createdAt:-1}`.

### 4.6b What was NOT tested
The React UI was compiled with `vite build` (no errors) but I could not open it in a browser here, so click-through behaviour (forms, 401 auto-logout redirect, filter chips, lazy-load fallback) has not been verified visually. The 401 logic is in `AuthContext.api()`; the server side of 401 is covered by the API tests. Please click through it once locally.

## 5. Richardson Maturity Model

- **Level 0 (one endpoint, RPC style):** not used; we have many resources.
- **Level 1 – Resources:** met. Separate URIs: `/hubs`, `/parcels`, `/parcels/my`.
- **Level 2 – HTTP verbs and status codes:** met. GET reads, POST creates (201), PATCH partially updates, and 400/401/403/404/409/422 are used meaningfully.
- **Level 3 – Hypermedia (HATEOAS):** not met. Responses carry no links such as `"cancel": "/parcels/:id/cancel"`, so clients must know URLs in advance. So the API is **Level 2**. Note also that `/parcels/:id/cancel` and `/status` are action-style sub-paths, a pragmatic choice rather than purely resource-oriented design.

## 6. Scaling analysis (Redis and message queues)

**Today's limits.** `node-cache` and the EventEmitter live inside one Node process. Run two instances behind a load balancer and each has its own cache (a hub update clears only one, so users can see stale hubs for up to 60 s), and an emitted event is only seen by the process that raised it. If the process crashes during the 2-second SMS window, the notification is lost.

**Redis for caching.** Move the hub cache to Redis so every instance shares one cache and one invalidation (`DEL hubs`) works everywhere. Keep the 60 s TTL as a safety net; add cache-aside for popular reads. Redis can also hold rate-limit counters and JWT revocation lists. Risks: an extra service to run, and cache-stampede when a hot key expires (mitigate with locking or jittered TTLs).

**Message queue for background work.** Replace the in-process EventEmitter with a durable queue (BullMQ on Redis for a start; RabbitMQ or Kafka at larger scale). The API publishes `parcel.booked` and returns; separate worker processes consume it, send the SMS via a provider, retry with back-off, and push failures to a dead-letter queue. Benefits: survives crashes, scales workers independently, absorbs traffic spikes. Costs: at-least-once delivery means handlers must be idempotent (key on `trackingId`), and there is operational overhead. For correctness, publish with an outbox pattern so a parcel saved in MongoDB is never missed by the queue.

**Other steps:** run stateless API replicas behind a load balancer; MongoDB replica set with read replicas for `GET /parcels/my`; keep the `customerId + createdAt` index; paginate `/parcels/my`; move to refresh tokens/httpOnly cookies.

## 7. Security notes
bcrypt (10 rounds) hashes; `passwordHash` is `select:false` and stripped in `toJSON`; JWT expires in 1 hour; role checks via `authorize`; the server alone computes charges; public registration ignores any `role` field; CORS limited to `CLIENT_ORIGIN`. Not included (add before production): rate limiting, helmet, HTTPS, token storage in httpOnly cookies (the token is in `localStorage` here for simplicity).
