<div align="center">
  <svg width="64" height="64" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="#115E46"/>
    <circle cx="6" cy="20" r="2.5" fill="#FBF9F5"/>
    <circle cx="34" cy="20" r="2.5" fill="#FBF9F5"/>
    <path d="M12 12L20 29L28 12" stroke="#FBF9F5" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="20" cy="11" r="2.2" fill="#D97706"/>
  </svg>
  <h1>Venuvia — Where Experiences Begin</h1>
  <p><strong>A Test-Driven Full-Stack Event Ticket Booking System</strong></p>
</div>

---

## 1. Project Overview

**Venuvia** is a full-stack Event Ticket Booking System built for the Incubyte Software Craftsperson TDD Kata. Users can register, authenticate with JWTs, discover and filter upcoming live events, reserve tickets with transactional race-condition protection, and cancel eligible bookings before an event begins. Administrators can create, update, soft-delete, and add seat capacity to events through a dedicated dashboard.

## 2. Features

- **JWT Authentication & Role-Based Access Control:** Separate `CUSTOMER` and `ADMIN` roles enforced on the backend; registration always assigns `CUSTOMER` and prevents privilege escalation.
- **Event Catalogue & Multi-Filter Search:** Browse upcoming non-deleted events sorted chronologically, inspect full details in an accessible Event Details modal, or filter simultaneously by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, and `maxPrice`.
- **Transactional Ticket Booking:** Atomic conditional seat updates inside database transactions prevent overselling under concurrent requests while locking `totalPrice` at purchase time.
- **Pre-Event Cancellation & Seat Restoration:** Booking owners can cancel `CONFIRMED` bookings prior to event start with atomic double-cancellation protection, instant seat restoration, and clear status notices.
- **Administrator Dashboard:** Live metrics derived from real event data, event creation/editing modals, capacity addition (`add-seats`) with live preview, optional past-events inspection (`?includePast=true`), and soft deletion preserving historical booking records.
- **Responsive Design:** Tailored **Deep Forest Emerald, Warm Cream & Copper Amber** UI supporting desktop, tablet, and mobile viewports.

## 3. User Roles

| Role | Capabilities |
|---|---|
| **Customer** (`CUSTOMER`) | Register, sign in/out, browse upcoming events, search & filter, book tickets, view personal booking history, cancel eligible pre-event bookings |
| **Administrator** (`ADMIN`) | All customer capabilities plus create, update, soft-delete events, add available seats, and manage events via `/admin` |

## 4. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide React
- **Backend:** Node.js, Express.js, TypeScript, Zod, `jsonwebtoken`, `bcryptjs`, Helmet, CORS
- **Database & ORM:** Prisma ORM with persistent file-based SQLite (`dev.db` for development, isolated `test.db` for automated tests; chosen after verifying PostgreSQL/Docker/WSL were unavailable in the local environment)
- **Testing & Quality:** Vitest, Supertest, React Testing Library, `@testing-library/user-event`, `@vitest/coverage-v8`, ESLint, Prettier, GitHub Actions CI

## 5. Architecture Overview

Venuvia follows a clean **modular monolith** architecture separating transport, validation, business logic, and persistence:

```text
venuvia/
├── backend/
│   ├── prisma/              # schema.prisma, SQL migrations, seed.ts
│   ├── src/
│   │   ├── config/          # env validation (Zod) & Prisma client singleton
│   │   ├── middleware/      # JWT authentication, role guards, error handler
│   │   ├── modules/
│   │   │   ├── auth/        # register & login controllers, services, schemas
│   │   │   ├── events/      # CRUD, multi-filter search, add-seats
│   │   │   └── bookings/    # transactional booking, my bookings, atomic cancel
│   │   ├── utils/           # clock provider, integer paise/INR money helpers, JWT, errors
│   │   ├── app.ts           # Express app factory (testable without binding a port)
│   │   └── server.ts        # HTTP entrypoint
│   └── tests/               # unit & integration suites against isolated test.db
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, Footer, EventCard, BookingModal, admin modals, UI primitives
│   │   ├── context/         # AuthContext (session storage & expiry cleanup)
│   │   ├── pages/           # Landing, Login, Register, ExploreEvents, MyBookings, AdminDashboard
│   │   ├── services/        # Typed fetch API client
│   │   ├── types/           # Shared frontend API types
│   │   └── utils/           # INR currency, UTC-to-local dates, availability helpers
│   └── tests/               # React Testing Library behavior suites
├── docs/                    # Assessment requirements checklist
├── prompts/                 # AI conversation export guide & transcripts
├── reports/                 # JSON & Markdown test/coverage reports
└── screenshots/             # Live application screenshots
```

## 6. Database Design

Defined in [schema.prisma](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/backend/prisma/schema.prisma) and migrated via [migration.sql](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/backend/prisma/migrations/20261212160803_init/migration.sql):

- **`User`:** `id` (UUID PK), `name`, `email` (unique), `passwordHash`, `role` (`CUSTOMER` | `ADMIN`), `createdAt`, `updatedAt`.
- **`Event`:** `id` (UUID PK), `eventCode` (unique), `name`, `venue`, `category`, `dateTime` (UTC), `ticketPricePaise` (integer minor currency units), `seatsAvailable`, `description`, `imageUrl`, `deletedAt` (soft delete), `createdAt`, `updatedAt`.
- **`Booking`:** `id` (UUID PK), `userId` (FK -> `User`, `ON DELETE RESTRICT`), `eventId` (FK -> `Event`, `ON DELETE RESTRICT`), `tickets`, `totalPricePaise` (immutable purchase-time total), `bookedAt`, `status` (`CONFIRMED` | `CANCELLED`), `cancelledAt`.

## 7. API Endpoint Documentation

All error responses follow a uniform envelope:

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Only 3 tickets are currently available."
  }
}
```

| Method & Path | Auth | Role | Purpose |
|---|---|---|---|
| `POST /api/auth/register` | Public | Any | Register a new `CUSTOMER` account |
| `POST /api/auth/login` | Public | Any | Authenticate and receive signed JWT + safe user DTO |
| `POST /api/events` | Bearer JWT | `ADMIN` | Create a new event with unique `eventCode` |
| `GET /api/events` | Bearer JWT | Any | List upcoming, non-deleted events chronologically |
| `GET /api/events/search` | Bearer JWT | Any | Filter upcoming events (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`) |
| `PUT /api/events/:id` | Bearer JWT | `ADMIN` | Update event details (retaining own code, rejecting conflicting codes) |
| `DELETE /api/events/:id` | Bearer JWT | `ADMIN` | Soft-delete an event while preserving booking history |
| `POST /api/events/:id/book` | Bearer JWT | Any | Atomically reserve `{ tickets }` and lock booking total |
| `POST /api/events/:id/add-seats` | Bearer JWT | `ADMIN` | Atomically add `{ seats }` to an active event |
| `GET /api/bookings/me` | Bearer JWT | Any | List authenticated user's bookings with event metadata |
| `POST /api/bookings/:id/cancel` | Bearer JWT | Owner | Cancel an eligible `CONFIRMED` booking and restore seats |

## 8. Business Rules

1. **Unique Event Code:** Normalized uppercase `eventCode` uniqueness enforced on creation and updates (`409 EVENT_CODE_EXISTS`).
2. **Ticket Quantity:** Must be a whole integer $\ge 1$ and $\le$ `seatsAvailable`; invalid payloads (`0`, negative, decimal, non-numeric) return `400` without altering seat counts.
3. **Past & Exact-Start Cutoff:** Events with `dateTime <= now` cannot be booked or cancelled (`409 EVENT_ALREADY_STARTED`).
4. **Immutable Booking Totals:** `totalPricePaise = ticketPricePaise * tickets` is stored on the `Booking` row at purchase time so later price edits do not alter past totals.
5. **Ownership & Single Cancellation:** Only the booking owner can cancel before event start; repeated or concurrent cancellations are rejected with `409 BOOKING_ALREADY_CANCELLED`.
6. **Add Seats Validation:** Admin-only positive whole integer check (`400 VALIDATION_ERROR` otherwise).

## 9. Concurrency and Transaction Handling

- **Booking (`bookTickets`):** Executes inside `prisma.$transaction` using an atomic conditional `updateMany` (`where: { id, deletedAt: null, dateTime: { gt: now }, seatsAvailable: { gte: tickets } }`) to decrement `seatsAvailable`. Because the guard and decrement occur in one SQL `UPDATE`, simultaneous requests cannot oversell seats. If `booking.create` fails (for example, foreign-key constraint violation), the transaction rolls back the seat deduction.
- **Cancellation (`cancelBooking`):** Transitions status atomically via `updateMany` (`where: { id, userId, status: 'CONFIRMED' }`) before incrementing `seatsAvailable`, guaranteeing concurrent cancellations cannot restore seats twice.
- **SQLite Lock Resilience:** `runWithSqliteRetry` retries transient `P2034` / `SQLITE_BUSY` write-lock conflicts with bounded backoff.

## 10. Setup & Local Run Instructions

### Prerequisites
- Node.js `v20+` (verified on `v24.14.0`) and npm (`v11.9.0`)
- Git

### Environment Configuration

1. **Backend (`backend/.env` and `backend/.env.test`):**
   Copy [backend/.env.example](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/backend/.env.example) to `backend/.env` and set a strong `JWT_SECRET` plus local `SEED_ADMIN_*` demo credentials. For tests, create `backend/.env.test` pointing `DATABASE_URL` to `file:./test.db` and `NODE_ENV=test`.
2. **Frontend (`frontend/.env`):**
   Copy [frontend/.env.example](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/frontend/.env.example) if overriding `VITE_API_BASE_URL` (defaults to `/api` proxied to `http://localhost:4000` by Vite).

### Backend Setup, Migration & Seed

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev
```

The seed script creates the administrator account from `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in `backend/.env` alongside 8 future sample events (including limited-seat and sold-out events). Customers can self-register at `/register`.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## 11. Testing & Measured Coverage

Run backend and frontend verification suites independently:

```bash
# Backend
cd backend
npm run typecheck
npm run lint
npm run test:coverage

# Frontend
cd frontend
npm run typecheck
npm run lint
npm run test:coverage
npm run build
```

### Actual Test Execution Summary (2026-12-13)

- **Backend:** **14 test files passed | 66 / 66 tests passed** (`93.94%` statements, `93.94%` lines, `93.10%` functions, `88.38%` branches)
- **Frontend:** **6 test files passed | 18 / 18 tests passed** (`91.62%` statements, `91.62%` lines, `75.80%` functions, `77.88%` branches)
- **Combined Automated Tests:** **20 test files passed | 84 / 84 tests passed** (plus live full-stack browser E2E verification across customer & admin workflows)
- Full breakdown & JSON artifacts: [test-report.md](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/reports/test-report.md)

## 12. TDD Development Workflow

The Git history demonstrates genuine Red-Green-Refactor cycles across backend and frontend features:

- Failing integration/unit tests (`test(red): ...`) were written and verified failing before implementation (`feat(green): ...`).
- Controllable time ([clock.ts](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/backend/src/utils/clock.ts)) and isolated `test.db` safeguards ([db.ts](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/backend/tests/helpers/db.ts)) keep tests deterministic and safe.
- All AI-assisted commits carry `Co-authored-by:` trailers.

## 13. Application Demo & Screenshots

### Live Walkthrough Preview (Plays Inline)

![Venuvia Full-Stack Demo](./demo/venuvia-demo.gif)

- **Full HD Video File:** [venuvia-demo.mp4](./demo/venuvia-demo.mp4) (`1280×720` H.264 MP4 covering registration, login, event discovery, filtering, booking, cancellation, admin CRUD, seat additions, and mobile layout)

| Landing Page | Registration Page |
|---|---|
| ![Landing Page](./screenshots/01-landing-page.png) | ![Registration Page](./screenshots/02-register-page.png) |

| Login Page | Explore Events |
|---|---|
| ![Login Page](./screenshots/03-login-page.png) | ![Explore Events](./screenshots/04-explore-events.png) |

| Search & Filtering | Booking Modal |
|---|---|
| ![Search & Filter](./screenshots/05-search-filter.png) | ![Booking Modal](./screenshots/06-booking-modal.png) |

| Booking Confirmed | My Bookings |
|---|---|
| ![Booking Confirmed](./screenshots/07-booking-confirmed.png) | ![My Bookings](./screenshots/08-my-bookings.png) |

| Admin Dashboard | Edit Event Modal |
|---|---|
| ![Admin Dashboard](./screenshots/09-admin-dashboard.png) | ![Edit Event Modal](./screenshots/10-admin-event-modal.png) |

| Mobile Responsive (`390×844`) |
|---|
| ![Mobile Responsive](./screenshots/11-mobile-responsive.png) |

---

## My AI Usage

> **Note for Author Review:** Please review and personalize this section before your final submission so it accurately reflects your personal workflow and verification steps.

### AI Tools Used
- **Google Antigravity (Gemini):** Primary development assistant used across architecture planning, Red-Green-Refactor TDD cycles, backend API & concurrency design, React/Tailwind frontend implementation, live UI inspection, and documentation.

### How AI Assisted
- **Planning & Architecture:** Structured the modular monolith layout, Prisma schema with integer paise currency units and soft deletion, and the phased TDD roadmap tracked in [assessment-checklist.md](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/docs/assessment-checklist.md).
- **TDD & Implementation:** Authored failing Vitest/Supertest integration tests first (`test(red)`), followed by minimal Express/Prisma implementations (`feat(green)`) and React Testing Library UI behavior tests.
- **Debugging & UI Polish:** Diagnosed and fixed a TypeScript `vite/client` type reference issue, accessible toggle label collisions in `RegisterPage`, and tablet-width navbar crowding observed during live screenshot inspection, as well as redesigning the color palette to Deep Forest Emerald, Warm Cream, and Copper Amber.

### Verification & Corrections
- Every backend and frontend feature was validated by executing `tsc --noEmit`, `eslint`, `vitest run --coverage`, and `vite build` after changes, plus live server probes and browser walkthroughs against `dev.db`.
- Automated browser inspection caught tablet-breakpoint navbar wrapping on `/admin`, prompting a responsive `lg:` breakpoint adjustment and tighter table spacing.
- AI assistance accelerated boilerplate and comprehensive edge-case test authoring, while architectural choices (atomic conditional `updateMany` for SQLite concurrency, paise pricing, soft deletion, and security boundaries) required explicit engineering reasoning.

### Conversation History Location
- Raw AI session transcripts and export instructions are documented in [prompts/README.md](file:///C:/Users/SW/.gemini/antigravity/scratch/venuvia/prompts/README.md).

---

## 14. Known Limitations & Future Improvements

### Known Limitations
- **Database Engine:** Local environment lacked Docker, PostgreSQL, and WSL, so persistent file-based SQLite was configured via Prisma (explicitly selected before implementation). Switching to PostgreSQL later requires updating `provider` in `schema.prisma` and `DATABASE_URL` plus regenerating migrations.
- **Automated E2E Suite:** Frontend tests run against mocked `fetch` responses in Vitest/jsdom rather than Playwright against a live browser; end-to-end behavior was verified manually/interactively against the live local servers.

### Future Improvements
- Migrate Prisma datasource to PostgreSQL with connection pooling for multi-instance production deployment.
- Add Playwright E2E regression tests to `.github/workflows/ci.yml`.
- Add pagination to `GET /api/events` and `GET /api/bookings/me` for large datasets.
