## 29. Implementation phases

Phase 1 — Foundation and responsive website

- [x] Project setup
- [x] Project documentation
- [x] Design system
- [x] Branding
- [x] Public website
- [x] Trailer catalog
- [x] Reusable components
- [x] Initial mock data

Phase 2 — Inventory and availability

- [x] Physical trailer inventory
- [x] Rental duration rules
- [x] Public availability calendar
- [x] Centralized availability engine
- [x] Reservation overlap validation

Phase 3 — Pricing and recommendations

- [x] Rental recommendation calculator
- [x] ZIP code delivery estimates
- [x] Mock distance provider
- [x] Dynamic pricing engine
- [x] Deposit and balance calculations

Phase 4 — Administrative operations

- [x] Administrative dashboard
- [x] FullCalendar
- [x] Blackout dates
- [x] Daily job limits
- [x] Staffing capacity
- [x] Delivery and pickup capacity
- [x] Individual date overrides
- [x] Inventory management

Phase 5 — Checkout and reservations

- [x] Public checkout
- [x] Temporary reservation holds
- [x] Simulated payments
- [x] Reservation confirmation
- [x] Customer records
- [x] Shared availability updates

Phase 6 — Custom orders and invoicing

- [x] Administrative custom orders
- [x] Negotiated pricing
- [x] Special discounts
- [x] Custom quotes
- [x] Printable invoices
- [x] Simulated private checkout links
- [x] Email previews and activity records

Phase 7 — MVP verification

- [x] Responsive testing
- [x] Unit tests
- [x] Integration tests
- [x] End-to-end tests
- [x] Bug fixes
- [x] Documentation
- [x] Private demonstration preparation

Phase 8 — Database and authentication

- [ ] Supabase migrations
- [ ] Seed data
- [ ] Authentication
- [ ] Row-level security
- [ ] Persistent production data adapters
- [ ] Transactional reservation logic

Phase 9 — External integrations

- [ ] Stripe test mode
- [ ] Stripe Invoicing
- [ ] Google Maps Routes API
- [ ] Resend
- [ ] Scheduled reminders
- [ ] Verified webhooks

Phase 10 — Production readiness

- [ ] Business-owner requirements validation
- [ ] Security review
- [ ] Payment reconciliation testing
- [ ] Production deployment preparation
- [ ] Monitoring
- [ ] Backup and recovery documentation
- [ ] Final acceptance testing

Complete the mock-data workflows before depending on external integrations.

If credentials are unavailable, continue using mock providers and document the remaining integration requirements.




## Phase 1 verification

Lint, strict typecheck, six Vitest checks, Next production build and five Playwright tests passed on Node 24 and Edge. The browser suite checks 18 routes at 375, 768, 1024 and 1440 pixels for successful responses, visible headings and horizontal overflow. It checks compact navigation and a separate date/ZIP → trailer → mock inquiry flow. No cross-browser or assistive technology audit yet. The full section 28 booking scenarios remain pending. Stop before Phase 2.


## Phase 2 verification

All five Phase 2 milestones above are complete in mock mode. Lint, TypeScript and production build passed. Vitest passed 25 checks and Playwright passed 12 tests on Edge including 375, 768, 1024 and 1440 px. Coverage includes scoped blocks, capacity, multi-day and repeated rentals, holds, Pacific time changes, calendar navigation, privacy checks and selection through quote preview. No transaction or real booking was attempted. See README.md for reproduction and mock constraints. 

## Public site follow-up

- [x] Use Manrope for all headings and correct the tablet trailer layout.
- [x] Add a light and dark theme control with browser persistence.
- [x] Document the local development preview.
- [x] Phase 3 — Guided trailer finder with availability and quote handoff.
- [x] Phase 4 — Owner-friendly site editor for images, color and content with previews, draft publishing and restore.


## Phase 3 verification

Lint, strict typecheck, production build, 34 Vitest checks and 21 Edge Playwright tests passed. The finder and calendar were checked at 375, 768, 1024 and 1440 px. Tests cover recommendations, availability and pickup capacity, mock distances and fees, rate modes, coupons, tax rounding, deposits, due dates, quote handoff, selected status colors and theme timing. Live preview routes returned HTTP 200. Real route validation, checkout, bookings and admin operations remain pending. Stop before Phase 4.


## Phase 4 verification

- [x] Owner dashboard, calendar and daily operations, manual assignment and conflict warnings
- [x] Editor draft, media replacement, private preview, publish and restore
- [x] Pricing settings, 100-mile cutoff and representative decision workflow

Lint, strict typecheck, production build, 40 Vitest checks and 27 Playwright tests passed. Edge coverage includes all nine admin sections at 375, 768, 1024 and 1440 pixels, month/week/day/list, inventory and pricing changes, public blackout propagation, conflict preservation, editor publishing and delivery review status. Both local admin and long-distance preview routes returned HTTP 200. These checks cover mock workflows only. 


## Phase 5 verification

- [x] Active catalog restricted to 2-, 3- and 4-stall categories.
- [x] Address and contact collection, hold, owner approval, terms, payment simulation and confirmation.
- [x] Private confirmation, payment snapshots, owner booking list, operational capacity updates and cancellation.

Lint, strict TypeScript, 47 Vitest tests, production build and 30 Playwright tests passed. Edge verification includes four checkout viewport widths, a second browser checking privacy and availability, payment decline and retry, confirmed deposit visibility in the owner dashboard and the request/approve/release flow. The live preview returned HTTP 200 for the catalog, availability, checkout and admin. Test writes used an isolated store. 

## Phase 6 verification

Lint, strict typecheck, 52 Vitest tests, production build and 31 Edge tests passed. The browser flow covered quote creation, mock email preview, private mobile checkout, altered amount rejection, deposit, printing, offline balance and link revocation. Local owner draft, owner quote and customer view fit 375, 768 and 1280 pixels. A separate unheld sample quote is available in the live mock store. 

## Phase 7 verification

All checks passed on the final revision. npm run lint, npm run typecheck, npm test (55 tests), npm run build and npm run test:e2e (33 tests in Edge). Responsive checks included 375, 768, 1024 and 1440 pixels. The first browser pass caught a nested schedule selector and an inquiry that did not persist. Both were fixed and the entire suite was rerun. The local demo also received a fictional inquiry and saved its follow-up. See DEMO.md for the owner presentation. Phase 8 remains pending.
