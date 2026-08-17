# Lux Trip Motors — Car Rental Platform

## What is Lux Trip Motors

Lux Trip Motors is a self-drive car rental business operating in Rwanda. This repo is its booking platform: a public site where anyone can browse the available fleet and reserve a car without creating an account, and an admin portal staff use to run the operation day to day.

**How a booking works today:** a visitor browses the fleet, picks a car and dates, and reserves it by entering just their full name, phone number, and email — no sign-up, no password, no OTP. A percentage of the rental fee (30% by default, admin-configurable) is charged online at reservation time via MTN Mobile Money or card (Flutterwave); the remaining balance plus the refundable security deposit are collected in person at pickup. Behind the scenes a lightweight customer record is created automatically and the booking silently gets a session so the customer can check "My bookings" / "My account" afterwards — no login step is ever shown.

**What staff can do from the admin portal:** manage the vehicle fleet (add cars, edit make/model/year/plate/category/location/rates/description, toggle a vehicle active/in-maintenance/retired to control what customers can book), manage bookings (view, create manual/walk-in bookings, record cash pickup payments, cancel/refund), run handover inspections and log maintenance, generate CSV reports and fleet analytics, and manage staff accounts. A few operational features (add-on pricing, ID-verification review, coupon/pricing-rule management, loyalty-program settings, fraud-flag review) still run in the backend but currently have no admin screen — see **Remaining steps** below.

The rest of this document covers running the stack locally, testing, and the design decisions and open items behind each phase of the build.

## Monorepo layout

```
apps/
  backend/   NestJS API (Prisma + PostgreSQL)
  frontend/  Customer-facing booking site (Next.js)
  admin/     Admin portal (Next.js)
```

Shared tooling: Turborepo + pnpm workspaces.

## Prerequisites

- Node.js 20+
- pnpm (`npm install -g pnpm` or `corepack enable`)
- Docker (for local PostgreSQL — or point `DATABASE_URL` at your own Postgres instance)

## 1. Install dependencies

```bash
pnpm install
```

## 2. Start local infrastructure

```bash
docker compose up -d postgres
```

This starts PostgreSQL on `localhost:5435` (user/pass/db: `luxtrip`/`luxtrip`/`luxtripmotors`) — port 5435 rather than the default 5432, since a machine may already have other local Postgres instances bound to 5432/5433/5434; adjust in `docker-compose.yml` and `DATABASE_URL` if 5435 is taken on yours too. A `minio` service is also included as an optional local stand-in for DigitalOcean Spaces if you want to test photo upload without real S3 credentials — see `docker-compose.yml`.

## 3. Configure environment variables

Copy each `.env.example` to `.env` and fill in real values as you get them (Flutterwave, DigitalOcean Spaces, Postmark, Africa's Talking). Placeholders work fine for local development — the corresponding integration just no-ops with a warning log instead of calling the real provider.

```bash
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
cp apps/admin/.env.example apps/admin/.env.local
```

## 4. Run database migrations + seed data

```bash
cd apps/backend
pnpm prisma:migrate      # creates the schema
pnpm prisma:seed         # seeds a Super Admin + vehicle categories + inspection checklist + loyalty settings + sample add-ons + fraud settings
```

The seed script prints the generated Super Admin email/password (defaults to `admin@luxtripmotors.example` / `ChangeMe123!` unless you set `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD` env vars first) — **change this password before going anywhere near production.**

## 5. Run everything

From the repo root:

```bash
pnpm dev
```

This runs all three apps in parallel via Turborepo:
- API: http://localhost:4000/api/v1
- Customer site: http://localhost:3000
- Admin portal: http://localhost:3001

If a port is already taken on your machine (common if something else — including an unrelated project's Docker containers — is already bound to 3000/3001), override it directly, e.g. `pnpm --filter frontend exec next dev -p 3010`, and update `CUSTOMER_WEB_URL`/`ADMIN_WEB_URL` in `apps/backend/.env` and each app's `NEXT_PUBLIC_API_BASE_URL` to match — the backend's CORS allowlist is origin-exact, so a mismatch here shows up as CORS errors on every API call from that app.

Log in to the admin portal with the seeded Super Admin credentials, add a vehicle category-appropriate car (with a daily rate) so the customer site has something to show, then walk through a booking on the customer site — no account needed, just full name/phone/email and dates.

## Payments in local dev

Flutterwave's webhook needs a public URL to reach your machine. For local testing, tunnel port 4000 (e.g. with `ngrok http 4000`) and register `https://<your-tunnel>/api/v1/payments/webhook/flutterwave` as the webhook URL in your Flutterwave dashboard, along with a secret hash matching `FLUTTERWAVE_SECRET_HASH`. Without this, bookings will sit in `PENDING_PAYMENT` until the payment window expires (30 min by default), since **a booking is only ever confirmed by a verified webhook, never by the checkout redirect alone.**

## Tests

```bash
cd apps/backend
pnpm test        # Jest unit + wiring tests
pnpm typecheck
pnpm build
```

Test coverage focuses on the highest-risk business logic:
- `src/bookings/booking-pricing.spec.ts` / `booking-state-machine.spec.ts` / `bookings.service.spec.ts` — pricing, the booking status state machine, and the DB-transaction/advisory-lock availability check (proves a second conflicting booking is rejected, never silently double-booked).
- `src/payments/payments.service.spec.ts` — the Flutterwave webhook handler: signature verification, idempotency on retried webhooks, and that it re-verifies with Flutterwave directly rather than trusting the webhook body's amount/status.
- `src/pricing/pricing.service.spec.ts` — coupon redemption concurrency (no double-spend on the last remaining use), long-rental discount tier selection, seasonal pricing rule resolution.
- `src/payments/cancellation-refund.spec.ts` — the cancellation refund policy (full refund >24h before pickup, deposit always refunded, refund capped at what remains unrefunded, and a declined Flutterwave refund is recorded as FAILED without blocking the cancellation itself).
- `src/pricing/pricing.service.spec.ts` (Phase 3 additions) — occupancy-based surge pricing: utilization % calculation with window-clipping and divide-by-zero guards, and that the surge multiplier only applies once utilization crosses the configured threshold.
- `src/loyalty/loyalty.service.spec.ts` — points redemption's concurrency guard (never redeems more points than the balance holds), points-earning calculation off the net pointable amount, and referral-bonus idempotency (never awarded twice, including a simulated unique-constraint race).
- `src/add-ons/add-ons.service.spec.ts` — add-on pricing (FLAT vs PER_DAY × quantity × rental days) and rejection of unknown/deactivated add-ons.
- `src/fraud/fraud.service.spec.ts` (Phase 4) — the booking-attempt and failed-payment velocity checks: no flag at or below threshold, a flag exactly once the threshold is exceeded.
- `src/currency/currency.service.spec.ts` (Phase 4) — display-currency conversion math, and rejection when a currency has no configured (or a deactivated) exchange rate.
- `src/data-privacy/data-privacy.service.spec.ts` (Phase 4) — the duplicate-pending-request guard, that an approved deletion request anonymizes the customer row and sets `isDeleted`, and that a rejected request never touches the customer row.
- `test/module-wiring.spec.ts` — compiles the full Nest module graph (including the Bookings ⇄ Payments circular dependency) to catch DI wiring mistakes without needing a live database.

Frontend/admin apps have `pnpm typecheck` and `pnpm build` scripts; no component tests yet (flagged below as an open item).

## Key design decisions (Phase 1)

- **Availability locking**: booking creation takes a Postgres advisory lock (`pg_advisory_xact_lock`) scoped to the vehicle inside a transaction, then checks for overlapping bookings before inserting — two concurrent requests for the same car/dates can never both succeed.
- **Booking state machine**: `PENDING_PAYMENT → CONFIRMED → ACTIVE → COMPLETED`, with `CANCELLED` reachable from any non-terminal state. See `src/bookings/booking-state-machine.ts`.
- **Payment confirmation**: bookings are confirmed only by the Flutterwave webhook, which re-verifies the transaction directly against Flutterwave's API (never trusting the webhook payload's amount/status alone) before transitioning the booking.
- **Deposits**: charged as part of the same checkout transaction as the rental fee (not a true card auth/capture hold, since MoMo has no equivalent).
- **Abandoned checkouts**: a `PENDING_PAYMENT` booking that isn't paid within `BOOKING_PAYMENT_DEADLINE_MINUTES` (default 30) is auto-cancelled by a cron job, releasing the vehicle.
- **Manual/walk-in bookings**: admin can create a booking for a phone/walk-in customer (creating a lightweight Customer record if needed) and optionally mark it as already paid in cash/in-person MoMo, which confirms it immediately without going through Flutterwave.
- **Single location**: no multi-branch modeling — `location` is a free-text field on Vehicle/Booking, per agreed scope.

## Key design decisions (Phase 2)

- **Cancellation & refunds are now automatic**: cancelling a booking (customer self-service or admin) applies a fixed policy — the rental fee is fully refunded if cancelled more than 24 hours before pickup, forfeited otherwise; **the deposit is always refunded in full** on cancellation, since it was never at risk if the rental never happened. This calls Flutterwave's refund API automatically; a failed/declined refund is recorded (`Refund.status = FAILED`) without blocking the cancellation, so admin can retry via the manual refund action.
- **Admin-initiated manual refunds** (goodwill, damage-cost deductions, retrying a failed automatic refund) are a separate, discretionary action restricted to **Super Admin only** (`POST /admin/payments/:id/refund`), since it lets an admin refund an arbitrary amount rather than a policy-bound one.
- **MoMo refund caveat**: Flutterwave's refund API is called generically for both card and MoMo — actual MoMo refund support/reliability varies by country and account, so a refund can legitimately come back declined. This is treated as a normal, expected outcome (not an exception), surfaced to admin via the `Refund` record.
- **Discounts stack independently**: coupon codes and automatic long-rental discount tiers are both computed off the *gross* rental amount and subtracted (never compounded), then the total charged is floored at 0. Coupon redemption is concurrency-safe — the usage-count increment is guarded by `usedCount < maxUses` in the same atomic UPDATE, so two customers racing for the last use of a limited coupon can't both succeed.
- **Seasonal pricing has no proration**: a `PricingRule` (vehicle- or category-scoped daily rate override for a date window) only applies when a booking's *entire* date range falls inside the rule; a booking spanning in and out of a seasonal window just uses the vehicle's normal rate. Simpler and unambiguous, at the cost of not prorating mixed-rate bookings.
- **ID/license verification and contract signing are informational, not gating**: per agreed Phase 2 scope, neither blocks any booking status transition — they're tracked (and shown to admin) as operational signals, not enforced checkpoints. If you want pickup to require a verified ID and a signed contract, that's a small guard to add to the `CONFIRMED → ACTIVE` transition later.
- **Rental agreements have no e-signature**: the system generates a printable HTML agreement (`GET /bookings/:id/agreement`, admin equivalent under `/admin/bookings/:id/agreement`) from booking/vehicle/customer data; the customer signs a physical printout at pickup, and admin marks it signed via a simple flag. The agreement wording is boilerplate, not legal advice — have it reviewed by a lawyer licensed in your operating country before relying on it commercially.
- **Inspection checklist is admin-configurable**, not hardcoded: `InspectionChecklistItem` rows define the current template; each `InspectionRecord` (check-in/check-out) stores a **snapshot** of the items/status/notes at that time, so editing the template later never rewrites historical inspection records.
- **Reports are CSV-only**, filterable by date range, vehicle, category, and location, with net revenue computed as successful payments minus successful refunds (not just gross booking totals).

## Key design decisions (Phase 3)

- **Self-drive only**: the driver/chauffeur assignment module from the Phase 3 blueprint was scoped out — Lux Trip Motors doesn't offer driven rentals — so there's no driver roster or assignment feature.
- **Occupancy-based surge pricing, not a general dynamic-pricing engine**: one admin-configurable rule per vehicle category (`utilization threshold %`, `surge %`, `window days`). At booking time, utilization is measured over `[now, now + windowDays]` — the % of that category's active-fleet vehicle-days already booked (CONFIRMED/ACTIVE) in that window. Crossing the threshold adds a flat surge % on top of whatever daily rate already applies (base or seasonal) for *new* bookings only; it never touches existing bookings. No proration — it's the surge multiplier or nothing.
- **Loyalty points + referral, not tiers**: customers earn points on every COMPLETED booking (net of discounts, plus add-ons; deposit excluded since it isn't real revenue), redeemable as a discount on a future booking. Both program parameters (RWF-per-point-earned, RWF-value-per-point-redeemed) and the referral bonus are admin-configurable via `/admin/loyalty-settings`. A referral bonus pays out to **both** referrer and referee, once, the first time the referee's booking is marked COMPLETED — enforced by a DB-unique constraint on the referee (`ReferralReward.refereeCustomerId`), so it can never double-pay even under a retry/race. Every point movement is recorded in an append-only `LoyaltyPointsLedger` for audit; `Customer.loyaltyPointsBalance` is a denormalized cache kept in sync inside the same transaction as each ledger entry. Points redemption uses the same guarded-`UPDATE` concurrency pattern as coupon codes (never redeems more than the balance holds, even racing two bookings at once).
- **Add-ons are catalog items with a pricing-time snapshot**: admin defines a FLAT or PER_DAY add-on (extra driver, GPS, child seat, damage waiver, or anything else); a `BookingAddOn` row snapshots its name/price at booking time, so a later catalog price change or deactivation never rewrites historical booking totals.
- **Maintenance scheduling is time-based only** (not mileage-based, per agreed Phase 3 scope): each vehicle has an optional `maintenanceIntervalDays` + `lastServiceAt`; logging a service (`POST /admin/vehicles/:id/maintenance-logs`) bumps `lastServiceAt` automatically. The maintenance-alerts endpoint flags any vehicle that's overdue **or has never had a service logged at all** (`NO_BASELINE`) — the latter matters because a vehicle with a schedule but no baseline can't otherwise be judged due or not.
- **Fleet analytics are computed on read, not pre-aggregated**: utilization (idle-time), per-vehicle profitability (revenue − refunds − maintenance cost), and maintenance alerts are all computed live from existing Booking/Payment/Refund/MaintenanceLog rows over an admin-chosen date range (default: trailing 30 days) — no new summary tables, so there's nothing to keep in sync.
- **Native mobile app / PWA were deferred**, per agreed Phase 3 scope — see risks below.

## Key design decisions (Phase 4)

- **Multi-currency is display-only scaffolding, not real multi-country expansion**: `CurrencyExchangeRate` rows (admin-configurable, `rwfPerUnit`) let the customer site show an estimated price in another currency (`GET /currencies` for the active list, converted client-side). **Checkout always charges in the vehicle's actual currency (RWF in practice) via Flutterwave** — no new payment rail, no per-country integration. This was an explicit scoping choice since no second market is confirmed yet; see risks below.
- **Fraud detection is velocity checks only, and never blocks anything**: two independent signals — more than `maxBookingAttemptsPerWindow` bookings by the same customer within `bookingWindowMinutes`, or more than `maxFailedPaymentsPerWindow` failed payments within `failedPaymentWindowMinutes` (both admin-configurable via `/admin/fraud-settings`) — set `Booking.flaggedForReview = true` and log a `FraudFlag` audit row. This is informational only, the same "flag, don't gate" philosophy already used for ID verification in Phase 2: a legitimate customer booking multiple cars for a trip is never auto-blocked, just surfaced to admin for a judgment call. Device fingerprinting was explicitly scoped out.
- **Data-subject rights toolkit, not a legal compliance sign-off**: a coding agent can't perform a real data-protection legal review, so Phase 4 instead ships concrete features a real review would likely ask for: signup consent capture (`Customer.consentAcceptedAt`/`consentVersion`, originally required at signup — see `CURRENT_CONSENT_VERSION` in `src/common/consent-version.ts`, and the note just below on why this is now dead code), a full self-service data export (`GET /customers/me/data-export`), and a "right to erasure" request flow. **Approval anonymizes the customer's PII in place rather than hard-deleting the row** (`fullName`→"Deleted Customer", `email`→null, `phone`→a `deleted-<id>` placeholder, `passwordHash`/`idDocumentUrl`→null) — Booking/Payment records must be retained for financial/legal reasons, so they stay intact but disconnected from identifiable PII. `Customer.isDeleted` is checked on **every** authenticated request in the JWT strategy, so an already-issued, still-valid JWT is rejected immediately after approval — no waiting for token expiry.
- **Signup originally required explicit consent** (`Customer.consentAcceptedAt`/`consentVersion`, captured at `POST /auth/customer/signup`) — since customer sign-in was later removed in favor of guest checkout (see Phase 5 below), nothing sets these fields anymore. They're flagged as an open item below rather than silently left to look like they still work.
- **Self-drive-only, corporate/partner API access, and advanced device-fingerprinting fraud detection were explicitly scoped out** for Phase 4, per agreed scope (see risks below for when to revisit).

## Key design decisions (Phase 5 — guest checkout & admin portal simplification)

- **Customer sign-in was removed entirely**: there is no more customer signup/login/OTP flow — `/login` and `/signup` on the customer site are gone, along with their backend endpoints, DTOs, `OtpService`, and the `OtpCode` table. Every customer is now identified purely through the booking form (full name, phone, email); `BookingsService.createGuestBooking` creates the `Customer` row on first booking (or reuses it by phone on repeat bookings) and silently issues the same JWT session (`AuthService.signCustomerToken`) that used to only follow an explicit login — so "My bookings"/"My account" keep working with zero visible sign-in step.
- **No coupon codes, add-ons, or driver selection at booking time**: the booking form only collects full name, phone, pickup/return dates, and email. The coupon, add-on, and pricing-rule *backend* (services, admin CRUD endpoints, Prisma models) are all still fully intact and still price add-ons/coupons if a booking is created with them via the API — there's just no customer-facing UI to select them anymore.
- **Advance payment replaces "pay everything online"**: a booking is confirmed by paying a percentage of the rental fee (`AdvancePaymentSettings.percent`, default 30%, admin-configurable via `GET/PATCH /admin/advance-payment-settings`) at reservation time; the remaining rental balance and the full security deposit are collected in person at pickup (`Booking.remainingBalanceAmount`, marked collected via the admin booking-detail page). The deposit is no longer part of the online checkout charge at all.
- **About / Services / Contact are static informational pages** on the customer site, linked from the main nav, with no booking logic of their own.
- **The admin portal's sidebar was trimmed to match what's actually staffed today**: Add-ons, ID verifications, Discounts & pricing, Loyalty program, and Fraud review no longer have admin screens (though their backend logic keeps running unattended — see the design decisions above for each), and QuickBooks Online sync was removed outright (code, Prisma model, and columns all deleted — it was never connected to a real account). The vehicle detail page gained a proper "Vehicle details" edit form (make/model/year/plate/category/location/rates/currency/description) alongside its existing status/maintenance controls, so editing a car no longer requires the database directly.

## Remaining steps / open questions before going live

**Directly left over from the guest-checkout and admin-portal changes (Phase 5):**

- **Build an admin screen for the advance-payment percentage** — `GET/PATCH /admin/advance-payment-settings` exists and is what `BookingsService` reads at booking time, but no admin page calls it yet; the only way to change the 30% default today is a direct API call or a DB edit.
- **Decide the fate of the five hidden admin screens** (Add-ons, ID verifications, Discounts & pricing, Loyalty program, Fraud review): their backend logic still runs fully unattended (add-on pricing, loyalty earning/redemption, coupon/pricing-rule application, fraud velocity flagging), but with no UI, staff can no longer approve/reject an ID document, clear a fraud flag, or edit a coupon/pricing rule/loyalty setting without going through the API directly. Rebuild the screens if this operational capability is needed, or explicitly decide it isn't yet.
- **Consent capture is currently dead code**: `Customer.consentAcceptedAt`/`consentVersion` (and `CURRENT_CONSENT_VERSION`) exist but nothing sets them anymore now that customer signup is gone — either capture consent somewhere in the guest-booking flow, or remove the fields if a consent record isn't actually needed for a no-account flow.
- **Referral capture is effectively non-functional**: the account page still shows a customer's referral code, but there's no `signup?ref=...` (or any other) entry point left that reads a referral code and links a new customer to it — a shared code currently does nothing. Either wire referral-code capture into the guest-booking flow or remove the referral UI.
- **CORS origins must match wherever each app is actually deployed**: `CUSTOMER_WEB_URL`/`ADMIN_WEB_URL` in `apps/backend/.env` are checked exact-match; a deploy (or even a local port override, see "Run everything" above) that doesn't update both sides will surface as CORS failures on every request from that app.

**Carried over from earlier phases:**

- **Flutterwave country/currency coverage**: confirm current MTN MoMo Rwanda coverage and fees directly with Flutterwave before launch — the blueprint doc flagged this as unverified as of writing. This matters even more now that refunds are automatic — confirm MoMo refund behavior specifically, not just collections.
- **Live-validated against a real database**: with Docker available, migrations were applied, the app was booted for real, and a full guest-booking → vehicle creation → booking creation flow was exercised end-to-end against actual PostgreSQL (not mocks) — confirming the advisory-lock/transaction path, pricing/rounding, and auth all work outside of unit tests. **Still not tested**: the Flutterwave checkout → webhook → confirmation → cancellation → refund leg, since that needs real Flutterwave sandbox credentials plus a public URL for the webhook (e.g. `ngrok`). Do this before launch, refunds especially.
- **SMS/email delivery**: Africa's Talking and Postmark integrations are wired but untested against real accounts (both no-op safely with placeholder keys).
- **No frontend component/e2e tests yet** — consider adding Playwright/Cypress coverage for the booking, checkout, cancellation, and admin inspection/refund flows.
- **Rate limiting / abuse protection isn't implemented on the admin login endpoint** — worth adding before public launch (the customer side has no password/OTP endpoint left to abuse, but admin login is still a plain email/password check with no throttling).
- **Cancellation policy is a single fixed rule** (24h cutoff, deposit always refunded) rather than per-vehicle/category policies — revisit if the business needs different terms for different vehicle tiers.
- **CSV report revenue and refund amounts aren't reconciled against Flutterwave's own dashboard** — worth a periodic manual reconciliation until that's automated (flagged as a risk in the original blueprint too).
- **Surge pricing thresholds/percentages have no real-world tuning yet** — the mechanism is built and tested, but the actual threshold %/surge % values need to be chosen based on real demand data once the platform has booking history.
- **Loyalty/referral point economics (RWF-per-point, redemption value, referral bonus) ship with arbitrary defaults** (1 point per 1,000 RWF spent, 10 RWF per point redeemed, 50-point referral bonus) — revisit these once there's a real cost-of-acquisition/margin model to base them on.
- **Driven rentals and a native mobile app/PWA were explicitly deferred** for Phase 3, per agreed scope — revisit if the business model or usage patterns change.
- **Multi-currency exchange rates are entered manually by an admin and never auto-refreshed** — there's no integration with a live FX rate provider, so a stale rate will silently misquote estimated prices until an admin updates it. Fine for "foundation only" scope; add a scheduled FX-rate-fetch job if the business genuinely expands beyond Rwanda.
- **Fraud velocity thresholds ship with untuned defaults** (5 booking attempts/hour, 3 failed payments/hour) — these were picked as reasonable starting points, not derived from real abuse patterns; revisit once there's real traffic to tune against. There's also no automated action beyond flagging — a human still has to review `/admin/fraud-flags` regularly for it to matter.
- **The data-deletion anonymization is not a full GDPR/legal sign-off** — it's a concrete, reviewable starting point (see the Phase 4 design decision above), not a substitute for an actual lawyer/DPO confirming it satisfies your specific regulatory obligations, especially once you have real international customers.
- **This is still not a formal security/compliance audit** — no penetration test, no data-flow diagram, no DPA templates for the third-party processors already in use (Flutterwave, DigitalOcean Spaces, Postmark, Africa's Talking). Commission one before handling significant transaction volume or scaling beyond Rwanda.
