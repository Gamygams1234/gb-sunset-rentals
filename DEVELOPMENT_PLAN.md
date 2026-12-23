## 29. Implementation phases

Phase 1 — Foundation and responsive website

- Project setup
- Project documentation
- Design system
- Branding
- Public website
- Trailer catalog
- Reusable components
- Initial mock data

Phase 2 — Inventory and availability

- Physical trailer inventory
- Rental duration rules
- Public availability calendar
- Centralized availability engine
- Reservation overlap validation

Phase 3 — Pricing and recommendations

- Rental recommendation calculator
- ZIP code delivery estimates
- Mock distance provider
- Dynamic pricing engine
- Deposit and balance calculations

Phase 4 — Administrative operations

- Administrative dashboard
- FullCalendar
- Blackout dates
- Daily job limits
- Staffing capacity
- Delivery and pickup capacity
- Individual date overrides
- Inventory management

Phase 5 — Checkout and reservations

- Public checkout
- Temporary reservation holds
- Simulated payments
- Reservation confirmation
- Customer records
- Shared availability updates

Phase 6 — Custom orders and invoicing

- Administrative custom orders
- Negotiated pricing
- Special discounts
- Custom quotes
- Printable invoices
- Simulated private checkout links
- Email previews and activity records

Phase 7 — MVP verification

- Responsive testing
- Unit tests
- Integration tests
- End-to-end tests
- Bug fixes
- Documentation
- Private demonstration preparation

Phase 8 — Database and authentication

- Supabase migrations
- Seed data
- Authentication
- Row-level security
- Persistent production data adapters
- Transactional reservation logic

Phase 9 — External integrations

- Stripe test mode
- Stripe Invoicing
- Google Maps Routes API
- Resend
- Scheduled reminders
- Verified webhooks

Phase 10 — Production readiness

- Business-owner requirements validation
- Security review
- Payment reconciliation testing
- Production deployment preparation
- Monitoring
- Backup and recovery documentation
- Final acceptance testing

Complete the mock-data workflows before depending on external integrations.

If credentials are unavailable, continue using mock providers and document the remaining integration requirements.



## Architecture decisions for later phases

Keep the catalog separate from physical units. Introduce server services per section 26 as workflows land. Use one shared mock repository for customer and admin data, then replace its storage adapter in Phase 8. A serialized local store can support single-process demos only. Never rely on it for multiple workers or durable holds.

### Availability

Use half-open intervals [start, end). Overlap exists when A.start < B.end and B.start < A.end. Convert local calendar boundaries in America/Los_Angeles to UTC instants, accounting for DST. Reject nonexistent times and resolve ambiguous times explicitly. Apply delivery, setup, event, pickup, cleaning and turnaround before checking reuse. Apply the default one-rental-per-local-day constraint in addition to interval checks. Global rules allow category overrides, including minimum hours, overnight, multi-day and explicitly enabled repeat bookings.

Public search, admin changes, custom offers and checkout must call the same availability service. Subtract maintenance, scoped blackouts, reservations and unexpired holds per physical ID. Independently check jobs, trailer counts, crews, employees per crew, towing vehicles, simultaneous work and separate delivery and pickup dates/windows. Date overrides precede weekly defaults. Reduced limits preserve existing commitments and flag conflicts. Recheck in a transaction at hold and confirmation, locking unit and capacity records together. Return only public quantities and windows.

### Money and records

One customer can own multiple orders. Version quotes and their lines against the order. An accepted order creates reservation items mapping to individual units. Holds expire separately. Keep immutable pricing snapshots, invoices and payment events linked by order ID, with separate reservation and payment states. Use unique provider event IDs. Reconcile paid conflicts without automatic confirmation.

Use integer cents and round percentage line items half up once, deriving balance by subtraction. ZIP estimates use a mock distance adapter. Server checkout must verify full-address driving mileage, dispatch, trip counts, included miles, zones, tiers, add-ons, discounts and taxes. Store authorized custom adjustments with original and final amounts, reason, actor and time. Never mutate public rates or skip capacity checks. Use expiring revocable private links, immutable paid invoices and separate credit records. See sections 14–21 and 24 for the detailed lifecycle.

## Phase 2 implementation notes

- lib/rentals/time.ts converts Pacific dates with Intl and round-trips UTC−07 and UTC−08 candidates. Nonexistent and repeated clock times fail validation. Calendar arithmetic moves by local date, elapsed minutes use UTC. Half-open ranges allow reuse exactly at release when same-day reuse is enabled.
- lib/rentals/request.ts defines validated URL state. lib/rentals/store.ts owns server-only mock fixtures. Each unit references a category slug. Operational status and maintenance flags are independent. Unit restrictions live in blocks. Current and upcoming assignments derive from job units and their busy times. An expiry on a job represents a hold.
- lib/rentals/engine.ts merges settings.rule with settings.byCategory[slug]. The custom model admits any event inside min and optional max minutes. Hourly requires whole hours, 12-hour requires 720 elapsed minutes, full-day stays within a single local day, overnight ends on the next local date and multi-day crosses dates. The multiple flag independently controls same-day reuse. Buffers remain mandatory. Event dates, optional prior-day delivery and next-day pickup define the rental footprint.
- choices returns feasible window pairs and independent per-category maxima. Never sum category maxima to infer capacity. Review checks the entire cart again. The calendar shows the best eligible pair for each date and the summary uses a specific pair. The server renders only public quantities and windows. Customer flows cannot write the fixture.
- Future hold and confirmation services must revalidate in the same transaction as allocation, excluding the converting hold itself. The mock allocation helper is a pure proposal. Calendar results cannot guarantee inventory. Admin editing remains Phase 4, checkout Phase 5 and transactional database work Phase 8.

## Customer experience and owner editing

Phase 3 — Add a “Find your trailer” entry on the homepage and catalog. Begin with event type, guests, duration, location and dates. Ask follow-up questions about the venue, existing restrooms, alcohol, space and accessibility per PROJECT_SPEC.md §12. Show a photo, recommended model and quantity, an explanation and alternatives. Recheck the shared availability service before suggesting a bookable combination. Carry answers into the calendar and quote request. Keep recommendations illustrative until owner approval.

Phase 4 — Add a website editor to the admin portal. Provide plain-language fields for homepage copy, contact details, service areas, FAQs and trailer descriptions. Include image replacement with alt text, accent color controls with contrast checks, mobile and desktop previews, save draft, publish and restore previous version. Store structured content in the shared mock store first. Separate content editing permissions from pricing, capacity and reservation permissions. Phase 8 should enforce those permissions and provide durable media storage before public use.
Public scheduling update — Use event times for setup and pickup planning. Show the estimated arrival, with no customer-facing logistics selectors. Reserve the physical unit for each event day and enforce actual busy intervals through cleanup even across midnight. The one-rental rule applies to event dates. Overlapping buffers independently prevent reuse.

## Phase 3 implementation

- app/finder/page.tsx collects event requirements. app/dates.tsx keeps dates synchronized. lib/rentals/request.ts validates URL choices and discards any supplied public end time. The approximate duration is used for sizing only.
- lib/rentals/recommend.ts enumerates combinations within the fleet and job capacity. Each candidate must pass the common availability service, including next-day pickup, before ranking by fewest units then least unused guest capacity. Site length applies per unit. Availability concerns the equipment and crew. Delivery coverage is estimated separately. No recommendation certifies accessibility or venue suitability.
- lib/rentals/demo.json holds mock pricing and recommendation settings. lib/rentals/pricing.ts calculates integer-cent line items on the server. The mock DistanceProvider maps the first matching ZIP prefix to sample driving miles. A future verified adapter must geocode a full address and route from the confirmed Riverside dispatch address. Never treat demo distances as verified. Supported modes are mileage, flat, zone, tier and a trusted custom delivery callback. Use tripMultiplier for one-way, return and repeated movements.
- Day rates come from lib/business.ts. For trusted internal inputs with known end times, optional durationRates by slug can supply packages keyed by elapsed minutes or hourly cents prorated by the minute. An exact package takes precedence. Public pricing uses calendar days. Add day charges, then the start-date surcharge, delivery, cleaning and extras. Deduct one capped promotion before tax. Round positive fractional cents half up per calculated component. Derive balance by subtraction. app/estimate.tsx renders this breakdown in both flows.
- Phase 5 must revalidate availability and calculate pricing again before payment using a full address and trusted rules, enforce terms acceptance and preserve the verified snapshot. Phase 4 dashboard configuration, Phase 6 negotiated adjustments and Phase 9 live service adapters remain future work.

## Phase 4 operations

The local owner dashboard uses FullCalendar under app/admin, with Pacific wall-clock event strings. lib/admin/operations.ts validates the requested change and delegates reservation assignment to the shared engine, restricting candidates to the selected physical IDs. The engine checks date-specific limits and existing overloaded trips before permitting new work. Warnings surface blocked or inactive assigned units. Staff counts and vehicles remain pooled. Pending delivery reviews appear on the calendar without holding physical stock. Advanced individual scheduling, routing and order lifecycle work remain deferred.

app/manage/route.ts processes same-origin local form submissions with role checks. lib/admin/data.ts manages revision checks, publication history, warnings and local persistence. app/media serves typed image bytes. The editor only accepts structured fields. A preview cookie switches the editor's browser to draft content. Uploaded images and draft data need protected storage and sanitization before deployment. Public components read published fields, never the admin record. Real authentication, database transactions, row policies and audit retention remain Phase 8 work.

The owner's subsequent 100-mile rule supersedes the earlier illustrative 120-mile radius. The shared pricing function enforces the cap regardless of fee formula. Standard prices are withheld above the boundary or when distance is unknown. Custom representative responses do not change the standard rate table. Phase 5 must repeat this check against final address distance, require matching authorization for exceptions, and recheck both inventory and capacity. Phase 6 will handle negotiated order records and private payment terms.

## Phase 5 checkout and reservation lifecycle

The public entry point is app/checkout/page.tsx. Form data containing personal information is posted to app/booking/route.ts. lib/rentals/checkout.ts validates the input, computes a server-side price from settings, calls the central allocator and records the booking with its own customer and event snapshot. Booking IDs are not authorization. HttpOnly per-booking cookies bind review and confirmation to the initiating browser. The form nonce prevents duplicate hold creation. A repeated successful payment submission returns the existing confirmation.

A pending booking has one expiring job in the same store used by the public calendar and manual reservations. Approval moves Pending approval to Payment due. Explicit release, denial and expiration free resources. Payment confirmation removes only this booking from the trial allocation, restricts the candidates to the held physical IDs, rechecks all capacity, schedule and price rules, and replaces the hold with one permanent allocation. The successful booking stores accepted terms time, amount, balance, service schedule, selected add-ons and physical assignments. Payment and reservation statuses remain distinct. No paid invoices are generated in this phase.

The active catalog and seed omit the former accessible demo category. Existing legacy physical units move into archivedUnits when the local data is next saved. Existing job records remain intact. Accessibility inquiries still go to the team. Future product additions should start with catalog configuration, verified specifications and a physical fleet entry.


## Phase 6 order and invoice lifecycle

lib/sales/service.ts stores custom order snapshots, receipts and mock outgoing messages. Draft prices originate in the shared pricing service. Saving records the owner role, timestamp, reason and totals in cents. Issuing and accepting the quote passes selected assets through the shared allocation engine. Custom checkout uses the existing reservation simulator with the stored negotiated bill. Confirmed bookings feed invoices through sync on read and commit. Payment receipts change the balance without rewriting price lines. Every private payment compares the current receipt count and expected amount before posting. Owner writes check the store revision.

app/admin/sales.tsx owns draft entry, review, search, payment recording and sandboxed React Email previews. app/offer renders a customer-safe document with print styles. The owner keeps full-page pricing context. A short dialog collects offline payment details. app/sales accepts loopback same-origin POST requests and separates owner actions from bearer checkout.

Production follow-up includes transactional locks and idempotency, hashed expiring tokens with log redaction, authenticated staff identities, persistent immutable invoice revisions, credit notes, verified addresses and tax policy. Stripe Invoicing should map stored cents, customer and order IDs to provider invoice lines, reconcile signed webhook events against receipts and preserve invoice history. Google and QuickBooks remain deferred. Phase 7 requires separate authorization.

## Phase 7 demonstration and CRM direction

The customer journey spans the finder, availability, contact details, review and confirmation. Owner sample loading uses a cloned mock store, searches nearby days for available assets and commits only after the complete set fits. lib/admin/desk.ts projects contact histories and totals from the same bookings, invoice receipts, delivery reviews and website inquiries. A drawer provides profile and schedule context. The owner can change a contact’s current stage, next action date and private note.

Future CRM work should introduce stable contact and organization IDs, separate opportunities per event, source attribution and a timestamped history of notes and tasks. Review possible duplicates before merging. Preserve prior quotes and reservation snapshots. Support assignees, reminders, pipeline reporting and consent preferences after authentication, staff permissions and database policies are in place. Google and QuickBooks mapping and synchronization remain deferred. No Phase 8 implementation is included here.
