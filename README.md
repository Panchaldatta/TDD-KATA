# EventPulse — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built using **Test-Driven Development (Red-Green-Refactor)**, **SOLID layered architecture**, **FastAPI + SQLAlchemy (PostgreSQL-ready)**, and a **React + TypeScript + Tailwind CSS** single-page application.

**Live Application (Vercel Production):**
- **Customer Portal:** https://eventpulse-tdd.vercel.app (`alex@eventpulse.com` / `UserPass!2026`)
- **Admin Studio Portal:** https://eventpulse-tdd.vercel.app/admin (`admin@eventpulse.com` / `AdminPass!2026`)

---

## Architecture & Tech Stack Decisions ("Why")

- **Backend — Python + FastAPI:**
  - Strong Pydantic v2 request/response validation, clean dependency injection (`Depends`), and automatic OpenAPI docs (`/docs`).
  - Clean layered architecture (`Routes -> Services -> Repositories -> SQLAlchemy Models`) adhering to **SOLID** principles so business rules remain decoupled from HTTP transport.
- **Database — PostgreSQL (with SQLAlchemy + local SQLite file fallback):**
  - Ticket booking requires **ACID transactions** and atomic seat decrements (`UPDATE events SET seats_available = seats_available - :tickets WHERE id = :id AND seats_available >= :tickets`) to prevent double-booking / overbooking under concurrent requests.
  - Configured via `DATABASE_URL` with `docker-compose.yml` for **PostgreSQL 16**, while defaulting to a persistent file-based SQLite database (`./event_booking.db`) for zero-setup local development.
- **Frontend — React + TypeScript + Tailwind CSS + Vite:**
  - Responsive, accessible SPA with custom modal dialogs, role-aware navigation, live price calculation, and strict state guards (disabling booking on sold-out or past events).
- **Security Practices:**
  - **Argon2id** (`argon2-cffi`) memory-hard password hashing with per-user salts.
  - **JWT (HS256)** with strict algorithm verification (explicitly rejecting `alg=none`), `exp` claim enforcement, and server-side session revocation via `token_version`.
  - **HttpOnly session cookies + Double-Submit CSRF (`X-CSRF-Token`)** for browser authentication (zero tokens stored in `localStorage`/`sessionStorage`), alongside standard `Authorization: Bearer` support for API clients.
  - Parameterized SQLAlchemy ORM queries, sliding-window rate limiting, and defensive HTTP headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Cache-Control: no-store` on auth responses).

---

## Project Structure

```text
├── docker-compose.yml          # PostgreSQL 16 container definition
├── docs/screenshots/           # Application screenshots (Customer & Admin views)
├── prompts/                    # Raw, unedited AI session history exports
├── backend/
│   ├── .env.example
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py             # FastAPI app, middleware, exception handlers
│   │   ├── seed.py             # Idempotent dev seed script
│   │   ├── core/               # Config, DB engine, security/JWT/Argon2
│   │   ├── models/             # User, Event, Booking ORM models
│   │   ├── schemas/            # Pydantic request/response contracts (incl. AdminAnalytics)
│   │   ├── repositories/       # Atomic SQL queries
│   │   ├── services/           # Business rules, analytics aggregation & validations
│   │   └── api/                # Auth dependencies & REST routes (/auth, /events, /bookings, /admin)
│   └── tests/                  # Pytest suite (auth, events, bookings, admin analytics, seed)
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── api/client.ts       # Fetch client with CSRF & credentials
        ├── hooks/              # Debounced search hook
        ├── utils/              # URL routing helpers, QR matrix generator, WebGL2 helper, formatters
        ├── components/         # AuthView, Navbar, SmearCarousel, EventsDashboard, BookModal,
        │                       # TicketPassModal, MyBookingsPage, AdminPanel, AdminAnalyticsCharts, WordmarkFooter
        └── __tests__/          # Vitest + React Testing Library specs
```

---

## Local Setup & Running Instructions

### 1. Database Setup

**Option A: PostgreSQL via Docker Compose (Recommended)**
```bash
docker compose up -d
```
Then set `DATABASE_URL` in `backend/.env`:
```env
DATABASE_URL=postgresql+psycopg2://event_app:change_me_in_prod@127.0.0.1:5432/event_booking
```

**Option B: Local File-Based SQLite (Zero External DB Setup)**
Copy `backend/.env.example` to `backend/.env` and keep the default `DATABASE_URL=sqlite:///./event_booking.db`.

### 2. Backend Setup & Run
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env

# Seed demo admin, demo user, and sample upcoming events (development only)
python -m app.seed

# Start FastAPI server on 127.0.0.1:8000
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Seeded development accounts (from `app/seed.py`):
- **Admin:** `admin@eventpulse.com` / `AdminPass!2026`
- **Standard User:** `alex@eventpulse.com` / `UserPass!2026`

### 3. Frontend Setup & Run
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173` in your browser (Vite proxies `/api/*` requests to `http://127.0.0.1:8000`).

---

## API Endpoints Summary

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new standard user |
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT + cookies |
| `POST` | `/api/auth/logout` | Protected | Revoke active tokens & clear cookies |
| `GET` | `/api/auth/me` | Protected | Fetch logged-in user profile |
| `POST` | `/api/events` | Admin | Create a new event (unique `event_code`) |
| `GET` | `/api/events` | Protected | List upcoming events chronologically |
| `GET` | `/api/events/search` | Protected | Filter by `name`, `venue`, `category`, date/price range |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Protected | Book `{ "tickets": N }` atomically |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ "seats": N }` to an event |
| `GET` | `/api/bookings/me` | Protected | View logged-in user's bookings (supports pagination) |
| `POST` | `/api/bookings/:id/cancel` | Protected | Owner cancels booking before event start |
| `GET` | `/api/admin/analytics` | Admin | Live revenue, sell-through rate, 7-day trend, leaderboard & ledger |

---

## Test Report

### Backend Test Suite (`pytest`)
Run from `backend/`:
```bash
pytest
```
Latest verified run:
- **30 passed in 13.34s** (`0 failed`, `0 skipped`)
  - `tests/test_admin_analytics.py`: 2 passed (admin-only RBAC guard, real revenue/cancellation aggregation, category split, 7-day trend, masked customer booking ledger)
  - `tests/test_auth.py`: 9 passed (registration, duplicate email, weak password, privilege escalation prevention, login, `alg=none` rejection, logout revocation, cookie CSRF)
  - `tests/test_events.py`: 9 passed (auth guard, admin RBAC, unique `event_code`, past event exclusion, multi-filter search, update conflict check, delete, limit/offset pagination & `X-Total-Count`, custom `image_url` persistence & XSS URI rejection)
  - `tests/test_bookings.py`: 9 passed (auth guard, atomic seat decrement & price snapshot, invalid ticket counts, past event rejection, admin add-seats, user isolation, owner-only cancel + seat restoration + double-cancel prevention, post-start cancel block, paginated bookings)
  - `tests/test_seed.py`: 1 passed (seed idempotency)

### Frontend Test Suite (`vitest`) & Build
Run from `frontend/`:
```bash
npm test
npm run build
```
Latest verified run:
- **17 passed in 5.49s** (`src/__tests__/App.test.tsx`: auth toggle, disabled `Book` button & `Filling Fast` badge, category pill search filter, `BookModal` live ticket total, `Cancel` button & Digital QR Ticket Pass, real QR matrix generation, `Pagination`, `Navbar` city/category/search/`Ctrl+K`/logout, `AdminPanel` create modal + poster upload/URL preview + Sold Out toggle + real analytics charts & Bookings Ledger, dedicated `/admin` portal routing & non-admin guard)
- **Production Build:** `tsc && vite build` succeeded cleanly (`dist/` bundle generated).

---

## Screenshots

### Authentication (Split Video & Festival Card — `/`)
![EventPulse Sign In](docs/screenshots/login.png)

### Customer Hero & City Discovery (`/` — WebGL2 Carousel & Navbar)
![EventPulse Upcoming Events Hero](docs/screenshots/events-hero.png)

### Event Catalog, Filters & Pagination
![EventPulse Event Catalog Grid](docs/screenshots/events-catalog.png)

### My Bookings & Digital QR Entry Pass (`/bookings`)
![EventPulse My Bookings & QR Pass](docs/screenshots/my-bookings-qr.png)

### Dedicated Admin Studio — Live Revenue Charts & Leaderboard (`/admin`)
![EventPulse Admin Studio Analytics](docs/screenshots/admin-analytics.png)

### Platform Bookings Ledger (`/admin` — Customer Transaction Audit)
![EventPulse Admin Bookings Ledger](docs/screenshots/admin-bookings-ledger.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used interactively as an engineering pair-programmer across stack evaluation, TDD test authoring, layered implementation, security hardening, UI/UX design iteration, and debugging.

### How AI Was Used
1. **Architecture & Stack Trade-offs:** Evaluated Node.js/TypeScript vs. Python/FastAPI and PostgreSQL vs. SQLite to match ACID booking requirements and interview clarity.
2. **TDD Red-Green-Refactor Workflow:** Drafted failing `pytest` specifications (`test_auth.py`, `test_events.py`, `test_bookings.py`, `test_admin_analytics.py`) before implementing repositories, services, and FastAPI routes, plus Vitest specs for frontend interactions.
3. **Security & Data Integrity:** Designed Argon2id hashing, HS256 JWT verification with `token_version` revocation, Double-Submit CSRF protection alongside `HttpOnly` cookies, atomic seat updates (`seats_available >= tickets`), and masked customer emails on the admin ledger.
4. **Full-Stack Features & Visual Verification:** Built the React + Tailwind SPA (split video auth, Navbar with city/search/wallet, WebGL2 `SmearCarousel` hero, scannable QR ticket pass generator, full-stack SQL pagination, dedicated `/admin` Studio with SVG trend/donut charts and Bookings Ledger) and automated headless Edge screenshots to inspect layouts across desktop and mobile viewports.

### Reflection
Using AI inside a strict Red-Green-Refactor workflow accelerated test coverage and edge-case discovery (such as SQLite/PostgreSQL timezone normalization, booking-time price snapshotting, concurrent double-cancel protection, and server-backed pagination) while every behavioral rule remained gated by automated tests. Raw, unedited session logs are preserved in `prompts/session-transcript.jsonl`.
