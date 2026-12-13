# Venuvia — Automated Test Execution & Coverage Report

- **Execution Date:** 2026-12-13 (IST)
- **Combined Result:** **84 / 84 tests passed** across **20 test files** (0 failed, 0 skipped)
- **Machine-Readable Artifacts:**
  - [backend-test-results.json](./backend-test-results.json)
  - [backend-coverage-summary.json](./backend-coverage-summary.json)
  - [frontend-test-results.json](./frontend-test-results.json)
  - [frontend-coverage-summary.json](./frontend-coverage-summary.json)

---

## 1. Backend Test Suite (`venuvia-backend`)

- **Framework:** Vitest v3.2.7, Supertest, Prisma Client, `@vitest/coverage-v8`
- **Database:** Isolated persistent SQLite (`backend/prisma/test.db`) migrated before suite execution
- **Command Executed:**
  ```bash
  npx vitest run --coverage --reporter=default --reporter=json --outputFile=../reports/backend-test-results.json
  ```
- **Totals:** **14 test files passed | 66 tests passed | 0 failed | 0 skipped**

### Measured Backend Code Coverage (`src/`)

| Metric | Coverage |
|---|---|
| Statements | **93.94%** |
| Lines | **93.94%** |
| Functions | **93.10%** |
| Branches | **88.38%** |

### Breakdown by Suite

| Suite | Type | Tests | Passed | Scope |
|---|---|---:|---:|---|
| `tests/unit/smoke.test.ts` | Unit | 1 | 1 | `/api/health` smoke endpoint |
| `tests/unit/env.test.ts` | Unit | 2 | 2 | Zod environment config validation |
| `tests/unit/auth.middleware.test.ts` | Unit | 7 | 7 | Missing/malformed/invalid/expired JWT, `CUSTOMER` vs `ADMIN` guard |
| `tests/unit/error.middleware.test.ts` | Unit | 3 | 3 | `404` unknown route, `400` malformed JSON, `500` stack trace suppression |
| `tests/integration/auth.register.test.ts` | Integration | 6 | 6 | Customer registration, bcrypt hash, duplicate email `409`, role escalation block |
| `tests/integration/auth.login.test.ts` | Integration | 4 | 4 | JWT login, safe DTO, wrong password/unknown email `401`, validation |
| `tests/integration/events.create.test.ts` | Integration | 6 | 6 | Admin create `201`, role guards, duplicate `eventCode`, price/seat validation |
| `tests/integration/events.search.test.ts` | Integration | 5 | 5 | Upcoming listing, name/venue/category/date/price multi-filter search |
| `tests/integration/events.mutate.test.ts` | Integration | 5 | 5 | Event update, own-code retention, conflicting code `409`, soft delete |
| `tests/integration/events.seats.test.ts` | Integration | 4 | 4 | Admin `add-seats`, role guard, positive integer validation |
| `tests/integration/bookings.create.test.ts` | Integration | 6 | 6 | Transactional booking, total price, exact seat boundary, invalid quantities |
| `tests/integration/bookings.rules-and-concurrency.test.ts` | Integration | 7 | 7 | Past/exact-start cutoffs, price immutability, rollback, 2- & 5-user concurrency |
| `tests/integration/bookings.cancel.test.ts` | Integration | 8 | 8 | Personal bookings, ownership `403`, start cutoff, double-cancel & concurrency |
| `tests/integration/e2e.lifecycle.test.ts` | Integration | 2 | 2 | End-to-end admin + customer API lifecycle & `includePast` role scoping |

---

## 2. Frontend Test Suite (`venuvia-frontend`)

- **Framework:** Vitest v3.2.7, React Testing Library, `@testing-library/user-event`, `jsdom`, `@vitest/coverage-v8`
- **Command Executed:**
  ```bash
  npx vitest run --coverage --reporter=default --reporter=json --outputFile=../reports/frontend-test-results.json
  ```
- **Totals:** **6 test files passed | 18 tests passed | 0 failed | 0 skipped**

### Measured Frontend Code Coverage (`src/`)

| Metric | Coverage |
|---|---|
| Statements | **91.62%** |
| Lines | **91.62%** |
| Functions | **75.80%** |
| Branches | **77.88%** |

### Breakdown by Suite

| Suite | Tests | Passed | Scope |
|---|---:|---:|---|
| `tests/smoke.test.tsx` | 1 | 1 | App rendering and hero headline |
| `tests/foundation.test.tsx` | 5 | 5 | INR/availability formatters, role-aware nav, protected routes, mobile menu |
| `tests/customer-auth.test.tsx` | 3 | 3 | Inline register validation, password toggle, login errors & redirect |
| `tests/customer-events-bookings.test.tsx` | 3 | 3 | Event listing, sold-out/past disabled buttons, search, booking modal, cancel dialog |
| `tests/admin-dashboard.test.tsx` | 2 | 2 | Create event modal, pre-filled edit, live add-seats preview, delete dialog |
| `tests/edge-cases.test.tsx` | 4 | 4 | Event details modal, booking error handling, cancelled/past hide, admin conflict & `includePast` |

---

## 3. Live End-to-End Browser Verification

- **Executed Against:** Compiled backend (`node dist/server.js` on `:4000` with `dev.db`) + Vite dev frontend (`:5173`) at `1280×800`
- **Verified Flows:**
  1. Customer registration (`POST /api/auth/register` -> `201`) and login (`POST /api/auth/login` -> `200`).
  2. Event Details modal -> Booking Modal -> `Booking Confirmed` with real seat decrement.
  3. My Bookings -> Cancel Booking confirmation dialog -> success banner & `CANCELLED` status + seat restoration.
  4. Admin login -> `Show past events` toggle -> Create Event -> Add Seats -> Delete Event cleanup.

## 4. Known Untested Areas

- `backend/src/server.ts` process entrypoint and `frontend/src/main.tsx` DOM mount are excluded from unit coverage (verified via live server startup and Vite production build).
- Automated Playwright test scripts are not included in CI; live full-stack E2E verification was executed interactively in the browser.
