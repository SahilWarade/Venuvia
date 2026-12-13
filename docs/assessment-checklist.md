# Venuvia — Assessment Requirements Checklist

This checklist maps every mandatory requirement from the Incubyte TDD Kata (Event Ticket Booking System) to its planned implementation location, automated tests, and current status.

> Updated continuously across development phases and verified before final submission.

---

## 1. Architecture, Stack & Environment

| Requirement | Planned Location | Verification | Status |
|---|---|---|---|
| Fresh Git repository initialized after assignment | Repository root (`git log`) | `git log --oneline` | Done (Phase 0) |
| Persistent relational database (SQLite via Prisma after local PostgreSQL/Docker blocker confirmed) | `backend/prisma/schema.prisma`, `backend/prisma/migrations/` | Prisma migrate & integration tests | Done (Phase 0) |
| Modular monolith RESTful API (Node.js, TypeScript, Express) | `backend/src/` | Build, lint, unit & integration tests | Done (Phase 0 — skeleton) |
| SPA Frontend (React, TypeScript, Vite, Tailwind CSS) | `frontend/src/` | Vitest + RTL tests & build | Done (Phase 0 — skeleton) |
| Isolated test database with cleanup safeguard | `backend/tests/helpers/db.ts` | Integration test suite | Done (Phase 1) |

## 2. Authentication & Authorization Endpoints

| Requirement | Endpoint / Rule | Implementation Location | Automated Tests | Status |
|---|---|---|---|---|
| User registration (hashes password, defaults role to `CUSTOMER`, rejects duplicate email) | `POST /api/auth/register` | `backend/src/modules/auth/` | `backend/tests/integration/auth.register.test.ts` | Done (Phase 1) |
| User login (verifies password hash, returns signed JWT + safe user DTO) | `POST /api/auth/login` | `backend/src/modules/auth/` | `backend/tests/integration/auth.login.test.ts` | Done (Phase 1) |
| JWT authentication middleware & role authorization middleware | `Authorization: Bearer <token>`, `ADMIN` vs `CUSTOMER` | `backend/src/middleware/auth.middleware.ts` | `backend/tests/unit/auth.middleware.test.ts` | Done (Phase 1) |
| Prevent role escalation via registration payload | Ignore/reject `role` in register body | `backend/src/modules/auth/` | `backend/tests/integration/auth.register.test.ts` | Done (Phase 1) |
| Secure admin seed mechanism | `backend/prisma/seed.ts` | `backend/prisma/seed.ts` | Verified via `npm run prisma:seed` | Done (Phase 1) |

## 3. Event Management Endpoints

| Requirement | Endpoint / Rule | Implementation Location | Automated Tests | Status |
|---|---|---|---|---|
| Create event (Admin only, unique `eventCode`) | `POST /api/events` | `backend/src/modules/events/` | `backend/tests/integration/events.create.test.ts` | Done (Phase 2) |
| List upcoming non-deleted events (Protected) | `GET /api/events` | `backend/src/modules/events/` | `backend/tests/integration/events.search.test.ts` | Done (Phase 2) |
| Search & filter events by name, venue, category, date range, price range | `GET /api/events/search` | `backend/src/modules/events/` | `backend/tests/integration/events.search.test.ts` | Done (Phase 2) |
| Update event (Admin only, allows keeping own code, rejects others' code) | `PUT /api/events/:id` | `backend/src/modules/events/` | `backend/tests/integration/events.mutate.test.ts` | Done (Phase 2) |
| Delete event (Admin only, preserves booking history via soft delete) | `DELETE /api/events/:id` | `backend/src/modules/events/` | `backend/tests/integration/events.mutate.test.ts` | Done (Phase 2) |

## 4. Booking & Seat Management Endpoints + Business Rules

| Requirement | Endpoint / Rule | Implementation Location | Automated Tests | Status |
|---|---|---|---|---|
| Book tickets (`tickets >= 1` whole number, `<= seatsAvailable`, not past/at start, not deleted) | `POST /api/events/:id/book` | `backend/src/modules/bookings/` | `backend/tests/integration/bookings.create.test.ts`, `bookings.rules-and-concurrency.test.ts` | Done (Phase 3) |
| Booking stores user, event, tickets, immutable total price (`price * tickets`), bookedAt, `CONFIRMED` | `POST /api/events/:id/book` | `backend/src/modules/bookings/` | `backend/tests/integration/bookings.create.test.ts`, `bookings.rules-and-concurrency.test.ts` | Done (Phase 3) |
| Concurrency protection against overselling | Atomic transaction / conditional update | `backend/src/modules/bookings/` | `backend/tests/integration/bookings.rules-and-concurrency.test.ts` | Done (Phase 3) |
| View authenticated user's bookings | `GET /api/bookings/me` | `backend/src/modules/bookings/` | `backend/tests/integration/bookings.cancel.test.ts` | Done (Phase 4) |
| Cancel booking (owner only, before start, atomic seat restoration, no double-cancel) | `POST /api/bookings/:id/cancel` | `backend/src/modules/bookings/` | `backend/tests/integration/bookings.cancel.test.ts` | Done (Phase 4) |
| Add seats to event (Admin only, positive whole number) | `POST /api/events/:id/add-seats` | `backend/src/modules/events/` | `backend/tests/integration/events.seats.test.ts` | Done (Phase 4) |

## 5. Frontend Application (React + Vite + Tailwind CSS)

| Requirement | Implementation Location | Automated Tests | Status |
|---|---|---|---|
| Design system, routing, auth context, protected routes, responsive navbar & footer | `frontend/src/` | `frontend/tests/foundation.test.tsx` | Done (Phase 5) |
| Public landing page ("Life is better live.") | `frontend/src/pages/LandingPage.tsx` | `frontend/tests/smoke.test.tsx` | Done (Phase 6) |
| Registration & Login forms with validation & password toggle | `frontend/src/pages/RegisterPage.tsx`, `LoginPage.tsx` | `frontend/tests/customer-auth.test.tsx` | Done (Phase 6) |
| Explore Events dashboard with search & multi-filter | `frontend/src/pages/ExploreEventsPage.tsx` | `frontend/tests/customer-events-bookings.test.tsx` | Done (Phase 6) |
| Booking modal/flow (quantity, total price, disabled when sold out or past) | `frontend/src/components/BookingModal.tsx`, `EventCard.tsx` | `frontend/tests/customer-events-bookings.test.tsx` | Done (Phase 6) |
| My Bookings page with Cancel button & confirmation dialog | `frontend/src/pages/MyBookingsPage.tsx` | `frontend/tests/customer-events-bookings.test.tsx` | Done (Phase 6) |
| Admin Dashboard (Create, Edit, Delete events + Add Seats) | `frontend/src/pages/AdminDashboardPage.tsx`, `src/components/admin/` | `frontend/tests/admin-dashboard.test.tsx` | Done (Phase 7) |

## 6. Process, Documentation & Submission Deliverables

| Deliverable | Location | Verification | Status |
|---|---|---|---|
| Genuine Red-Green-Refactor TDD commit history | Git log | `git log --stat` | Done |
| AI Co-authored-by trailers on AI-assisted commits | Git log | `git log` | Done |
| Comprehensive `README.md` with `My AI Usage` section | `README.md` | Verified against Section 16 | Done (review/personalize before submission) |
| Genuine test report & measured coverage | `reports/` | Generated from actual test runs (66 backend + 18 frontend = 84 passed + live E2E) | Done |
| Application screenshots & demo video | `screenshots/`, `demo/venuvia-demo.mp4` | Captured from live app (all 11 screens + full-stack MP4 walkthrough) | Done |
| Original AI conversation histories | `prompts/` | Instructions & index in `prompts/README.md` (copy final session log after wrap-up) | Pending post-session copy |
