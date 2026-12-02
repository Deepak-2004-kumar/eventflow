# EventFlow — Advanced Full-Stack Event Management & Tracking Platform

EventFlow is a production-grade full-stack event management, atomic ticket booking, cryptographic QR pass, and real-time analytics SaaS platform built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **PostgreSQL / Supabase**.

---

## Core Architecture & Security

- **Authentication & Sessions**: JWT access + refresh tokens stored strictly in `HttpOnly`, `SameSite` cookies (never in `localStorage`), bcrypt password hashing, refresh-token rotation with reuse-detection family revocation, and rate-limited auth endpoints.
- **Role-Based Access Control (RBAC)**:
  - **Attendee**: Browse/search/filter events, bookmark favorites, book free & paid tickets, view/download/print QR passes, manage bookings & cancellations, submit organizer applications, view notifications.
  - **Organizer**: Create/edit/publish/unpublish/cancel events, upload banners (Supabase Storage or local `/uploads` fallback), configure multi-tier ticket inventory, scan QR passes via camera (`html5-qrcode`) or manual code, view attendee rosters and interactive Recharts analytics.
  - **Admin**: Platform KPIs, event moderation & approval queue, user/role governance, organizer application review, category management, booking oversight, and immutable audit logs.
- **Concurrency-Safe Ticketing**: PostgreSQL transactions (`BEGIN ... FOR UPDATE ... COMMIT`) prevent overselling under simultaneous booking requests, enforce idempotency keys, and verify sandbox payment confirmations server-side via HMAC signatures.
- **Cryptographic QR Passes**: QR payloads (`EF1:<ticket_code>:<hmac>`) use random non-sequential ticket codes and server-side SHA-256 token hashes. Check-ins use conditional atomic SQL updates + `UNIQUE(ticket_id)` constraints to block duplicate scans.

---

## Project Structure

```text
eventflow/
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/         # UI, layout, event cards, notification bell
│   │   ├── context/            # AuthContext (cookie session), ToastContext
│   │   ├── layouts/            # PublicLayout, DashboardLayout
│   │   ├── pages/
│   │   │   ├── public/         # Landing, Events, EventDetails, Auth pages
│   │   │   ├── attendee/       # Overview, Bookings, QR Tickets, Favorites, Profile
│   │   │   ├── organizer/      # Studio, Events, EventForm, Attendees, QR Scanner, Analytics
│   │   │   └── admin/          # Console, Moderation, Users, Apps, Categories, AuditLogs
│   │   ├── routes/             # ProtectedRoute (RBAC)
│   │   ├── services/           # Axios client with automatic cookie refresh
│   │   ├── test/               # Vitest + React Testing Library specs
│   │   └── utils/              # Date-fns & currency formatters
│   └── vercel.json             # Vercel SPA routing config
├── server/                     # Express.js REST API
│   ├── config/                 # env, db (pg Pool + embedded PGlite fallback), supabase
│   ├── controllers/            # auth, event, booking, ticket, organizer, admin, notification
│   ├── middleware/             # auth cookies/RBAC, Zod validate, rateLimiter, multer, errorHandler
│   ├── routes/                 # Modular Express routers
│   ├── services/               # auditService, emailService (Nodemailer), notificationService, paymentService
│   ├── validators/             # Zod request schemas
│   ├── scripts/                # migrate.js, seed.js
│   ├── tests/                  # Supertest + Vitest integration tests
│   └── server.js
├── database/
│   ├── migrations/             # 001_initial_schema.sql, 002_indexes.sql, 003_rls_policies.sql
│   ├── schema.sql
│   └── seed.sql
├── render.yaml                 # Render backend deployment blueprint
└── .env.example
```

---

## Demo Accounts (Pre-seeded)

All seeded accounts share the password: `EventFlow@2026!`

| Role | Email | Workspace |
| --- | --- | --- |
| **Admin** | `admin@eventflow.io` | `/admin` |
| **Organizer** | `organizer@eventflow.io` | `/organizer` |
| **Attendee** | `attendee@eventflow.io` | `/dashboard` |

---

## Local Setup & Running

### 1. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Environment Variables
Copy `.env.example` to `.env` at the repository root (and optionally `client/.env` if deploying frontend separately).

> **Zero-Config Local Database Mode**: When `DATABASE_URL` is left blank in development, EventFlow automatically boots an embedded PostgreSQL instance (`@electric-sql/pglite` persisted to `server/.pglite-data`) and runs all SQL migrations and seed data automatically!

To connect **Supabase PostgreSQL & Storage**:
```env
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
PG_SSL=true
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
SUPABASE_STORAGE_BUCKET=event-banners
```

### 3. Run Database Migrations & Seed (for external/Supabase PostgreSQL)
```bash
npm run db:migrate
npm run db:seed
```
Or paste `database/migrations/001_initial_schema.sql`, `002_indexes.sql`, `003_rls_policies.sql`, and `database/seed.sql` into the **Supabase SQL Editor**.

### 4. Start Development Servers
Terminal 1 (Backend API on `http://localhost:5000`):
```bash
npm run dev:server
```
Terminal 2 (Frontend Vite dev server on `http://localhost:5173`):
```bash
npm run dev:client
```

---

## Testing & Production Build

Run backend integration tests and frontend tests:
```bash
npm test
```

Run production build for frontend:
```bash
npm run build
```

---

## REST API Summary

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/organizer-application`
- **Events**: `GET /api/events`, `GET /api/events/categories`, `GET /api/events/:id`, `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/favorite`, `POST /api/events/:id/reviews`
- **Bookings**: `POST /api/bookings`, `POST /api/bookings/:id/confirm-payment`, `GET /api/bookings/my-bookings`, `GET /api/bookings/:id`, `POST /api/bookings/:id/cancel`
- **Tickets**: `GET /api/tickets/my-tickets`, `GET /api/tickets/:id`, `GET /api/tickets/:id/qr`
- **Organizer**: `GET /api/organizer/dashboard`, `GET /api/organizer/events`, `PATCH /api/organizer/events/:id/status`, `GET /api/organizer/analytics`, `GET /api/organizer/attendees`, `POST /api/organizer/check-in`
- **Admin**: `GET /api/admin/dashboard`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/events`, `PATCH /api/admin/events/:id/approve`, `GET /api/admin/bookings`, `GET/POST/PUT/DELETE /api/admin/categories`, `GET/PATCH /api/admin/organizer-applications`, `GET /api/admin/audit-logs`
- **Notifications & Public**: `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `POST /api/notifications/read-all`, `GET /api/public/stats`, `POST /api/public/newsletter`

---

## Deployment Instructions

1. **Database (Supabase)**:
   - Create a Supabase project, run the SQL migrations in `database/migrations/` and `database/seed.sql`.
   - Create a public Storage bucket named `event-banners` for banner uploads.
2. **Backend (Render)**:
   - Connect your repo using `render.yaml` (rootDir: `server`, startCommand: `npm start`).
   - Set `DATABASE_URL`, `PG_SSL=true`, `CLIENT_URL=https://your-vercel-app.vercel.app`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `QR_SIGNING_SECRET`, and optional SMTP/Supabase Storage vars.
3. **Frontend (Vercel)**:
   - Import the repo in Vercel with Root Directory set to `client`.
   - Set `VITE_API_URL=https://your-render-api.onrender.com/api`.
   - `client/vercel.json` handles SPA client-side routing automatically.
