# Sunset Luxury Rentals — Full-Stack Rental Management Platform

## 1. Role and project objective

Act as a senior full-stack software engineer, software architect, UI/UX designer, database engineer, and QA engineer.

Build a modern, responsive, full-stack rental management platform for Sunset Luxury Rentals, a luxury restroom trailer rental business based in Riverside, California.

The platform should combine:

- A premium customer-facing website
- E-commerce functionality
- Interactive date-based availability discovery
- Rental recommendations
- Physical inventory management
- Workforce and operational capacity management
- Dynamic delivery pricing
- Online reservations
- Secure payments
- Customer relationship management
- Custom orders and negotiated pricing
- Invoicing
- Automated email communications
- Administrative reporting

The long-term objective is to create a reusable rental management platform that can eventually be adapted to other rental businesses.

Sunset Luxury Rentals will be the first implementation.

Work directly in the project repository and generate actual functional source files rather than merely providing code examples.

## 2. Development approach

Before implementation:

- Inspect the existing repository and attached reference screenshots.
- Save this entire specification in PROJECT_SPEC.md.
- Create AGENTS.md containing development conventions.
- Create DEVELOPMENT_PLAN.md containing implementation phases.
- Create TASKS.md containing a requirements checklist.
- Create ASSUMPTIONS.md documenting unverified business requirements.
- Create README.md containing setup and development instructions.

Implement the application incrementally.

Preserve the complete project specification across development sessions.

Do not remove future requirements simply because they are outside the current implementation phase.

Use reasonable architectural decisions and document assumptions.

Prioritize functional end-to-end workflows over decorative features.

After each implementation phase:

- Run linting.
- Run TypeScript type checking.
- Run relevant automated tests.
- Run a production build where possible.
- Resolve errors and regressions.
- Update TASKS.md.
- Document completed functionality and remaining limitations.

Do not claim functionality has been verified unless it has actually been tested.

## 3. Technology stack

Use compatible stable versions of:

- Next.js with App Router
- TypeScript with strict mode
- React
- Tailwind CSS
- SCSS Modules where necessary
- shadcn/ui
- Font Awesome React
- React Hook Form
- Zod
- FullCalendar
- Supabase and PostgreSQL
- Stripe Checkout
- Stripe Invoicing
- Google Maps Geocoding and Routes APIs
- Resend
- React Email
- Recharts
- Vitest
- Playwright

Use npm as the package manager.

Use official Font Awesome React packages for custom application icons.

Configure Font Awesome correctly for Next.js App Router and use individual icon imports where practical.

Avoid unnecessary duplicate icon libraries.

Use reusable components, centralized business logic, and maintainable architecture.

Avoid unnecessary enterprise abstractions.

The codebase should remain understandable to a developer learning React and Next.js.

## 4. Existing website and visual redesign

Analyze the attached screenshots of the existing Sunset Luxury Rentals website.

Use the existing website as a reference for:

- Logo
- Business identity
- Orange and black branding
- Existing trailer photography
- Services
- Business information
- Service areas
- Frequently asked questions
- Existing content

Do not recreate the existing website one-to-one.

Create a modern, premium, conversion-focused redesign that feels like a natural evolution of the existing business.

Use:

- Black and orange branding
- Clean neutral backgrounds
- Professional typography
- Consistent spacing
- Compact responsive navigation
- High-quality product photography
- Clear calls to action
- Accessible forms
- Professional product cards
- Mobile-friendly layouts

Avoid generic AI-generated designs, excessive gradients, oversized navigation, and unnecessary animations.

Do not fabricate actual customer reviews, business credentials, trailer specifications, pricing, or contact information.

Clearly identify placeholder content.

Create centralized branding and business configuration files.

## 5. GolfNow design clarification

GolfNow is referenced exclusively as inspiration for interactive date-based availability discovery.

Do not replicate GolfNow's branding, typography, website layout, navigation, product cards, or overall visual design.

Do not assume restroom trailer rentals operate like short golf tee times.

The desired functionality is a customer-facing calendar that allows customers to select dates and view available rental inventory and eligible delivery or pickup times.

The website should have its own original visual identity appropriate for a luxury restroom trailer rental business.

## 6. Public-facing website

Create the following pages:

- Homepage
- Trailer catalog
- Individual trailer details
- Availability calendar
- Rental recommendation calculator
- Shopping cart or booking summary
- Checkout
- Reservation confirmation
- Request a quote
- Contact
- About
- Frequently asked questions
- Service areas
- Blog listing
- Dynamic blog articles
- Private customer quote and payment pages
- Rental terms
- Privacy policy placeholder

The homepage should include:

- Premium hero section
- Date-based availability search
- Delivery ZIP code search
- Featured rental trailers
- Rental benefits
- Trailer amenities
- Event categories
- How the rental process works
- Service areas
- Verified testimonials when available
- Frequently asked questions
- Blog previews
- Calls to action
- Professional footer

Create realistic blog titles using Lorem Ipsum placeholder article content.

Include semantic HTML, metadata, internal linking, and SEO-ready architecture.

Prevent indexing of the demonstration website.

## 7. Trailer catalog and physical inventory

Create configurable demonstration trailer categories:

- 2-stall luxury restroom trailer
- 3-stall luxury restroom trailer
- 4-stall luxury restroom trailer
- Accessible restroom trailer

These categories and specifications are illustrative until confirmed by the business owner.

Each trailer category should support:

- Name
- Description
- Images
- Amenities
- Dimensions
- Capacity guidelines
- Accessibility information
- Setup requirements
- Rental pricing
- Rental duration rules

Support multiple individual physical trailers belonging to the same category.

Each physical trailer should have:

- Unique identifier
- Trailer category
- Operational status
- Maintenance status
- Availability restrictions
- Current reservation
- Upcoming reservations
- Cleaning requirements
- Turnaround requirements
- Optional administrative notes

Allow administrators to add, edit, deactivate, and manage individual physical trailers.

Do not treat a trailer category as a single physical inventory item.

## 8. Flexible rental duration

Do not assume all rentals have the same duration.

Support configurable rental models:

- One rental per physical trailer per calendar day
- Hourly rentals
- Minimum rental duration
- 12-hour rentals
- Full-day rentals
- Overnight rentals
- Multi-day rentals
- Custom rental durations
- Multiple rentals per physical trailer per day when explicitly enabled

Default the demonstration to one rental per physical trailer per calendar day until the business owner confirms actual operating procedures.

Allow rental rules to be configured globally and by trailer category.

Distinguish between:

- Delivery date and time
- Setup duration
- Event start date and time
- Event end date and time
- Pickup date and time
- Cleaning duration
- Turnaround duration
- Next eligible rental date and time

A physical trailer must remain unavailable throughout its applicable reservation and operational turnaround period.

Delivery and pickup windows must be configurable independently of the event duration.

Support reservations spanning multiple calendar days.

Use America/Los_Angeles as the business time zone.

Document date-range overlap rules and time-zone handling.

## 9. Customer-facing availability calendar

Create a responsive interactive availability calendar.

Customers should be able to:

- Select an event date.
- Select a rental start and end date.
- Enter event start and end times when applicable.
- Enter a delivery ZIP code.
- Enter guest count.
- Filter by trailer category.
- View available trailer categories and quantities.
- View eligible delivery and pickup options.
- Navigate between dates.
- Compare available trailers.
- Select one or multiple trailers.
- Continue to checkout.
- Request a custom quote.

Display available, limited availability, and unavailable dates.

Provide alternative dates or trailer configurations when appropriate.

Do not expose private customer information, staffing information, administrative notes, or internal blackout reasons.

Preserve customer selections throughout the recommendation, availability, catalog, and checkout workflows.

Optimize the calendar experience for mobile devices.

## 10. Centralized availability engine

Build a centralized availability service shared by the public website, administrative dashboard, custom orders, and checkout system.

Availability must account for:

- Physical trailer inventory
- Trailer category
- Rental duration
- Existing reservations
- Active checkout holds
- Business-wide blackout dates
- Trailer-category blackout dates
- Individual trailer blackout dates
- Maintenance schedules
- Staffing capacity
- Delivery crew capacity
- Transportation capacity
- Maximum jobs per day
- Maximum trailers delivered per day
- Maximum pickups per day
- Delivery and pickup windows
- Setup and cleaning buffers
- Minimum booking notice
- Business operating hours

Treat physical inventory and operational capacity as separate constraints.

For example, six trailers may be physically available, but the business may only have enough manpower to deliver two trailers that day.

Prevent additional reservations when any applicable capacity constraint has been reached.

Distinguish between:

- Number of customer jobs
- Number of physical trailers reserved
- Number of deliveries
- Number of pickups
- Number of employees
- Number of delivery crews
- Number of towing vehicles

A single customer job may contain multiple trailers.

Evaluate delivery and pickup capacity on their respective scheduled dates.

Do not assume employees remain occupied for the entire duration of an event.

Do not assume each employee can independently deliver a trailer.

Revalidate all applicable constraints before creating reservation holds and confirming reservations.

Use transactional database operations and appropriate constraints to prevent concurrent bookings from exceeding capacity.

## 11. Administrative calendar and capacity management

Create an administrative calendar using FullCalendar.

Support monthly, weekly, daily, and list views.

Allow administrators to:

- View confirmed reservations.
- View active reservation holds.
- View pending orders.
- Create manual reservations.
- Edit existing reservations.
- Assign physical trailers.
- Block individual dates.
- Block date ranges.
- Block specific time periods.
- Block the entire business.
- Block trailer categories.
- Block individual trailers.
- Schedule maintenance.
- Create recurring closures.
- Configure operating hours.
- Configure delivery and pickup windows.
- Remove or edit availability restrictions.

Support private blackout reasons such as:

- Vacation
- Holidays
- Maintenance
- Staffing shortages
- Private events
- Personal commitments
- Custom reasons

Create a daily operations and capacity management interface.

Allow administrators to configure:

- Default daily job limits
- Job limits by day of the week
- Individual date overrides
- Unlimited job capacity subject to other constraints
- Available employees per day
- Available delivery crews
- Employees required per crew
- Available towing vehicles
- Maximum deliveries per crew per day
- Maximum pickups per crew per day
- Maximum trailers delivered per day
- Maximum trailers picked up per day
- Maximum simultaneous deliveries
- Available delivery and pickup windows

Support recurring weekly defaults and individual date overrides.

Allow an administrator to reduce workload without closing the entire business.

For example:

- Six physical trailers are available.
- Two employees are working.
- Each employee can independently deliver one trailer.
- Only two trailer deliveries are permitted that day.

Alternatively, an administrator may have sufficient staff and inventory but voluntarily limit the business to two customer jobs.

Allow administrators to increase capacity when additional manpower becomes available.

If capacity is reduced below existing confirmed commitments, display a warning and prevent additional reservations.

Do not silently cancel existing reservations.

For the MVP, prioritize configurable employee counts, crew capacity, daily delivery limits, job limits, blackout dates, and individual date overrides.

Prepare named employee scheduling, vehicle assignment, and advanced route optimization for future development.

## 12. Rental recommendation calculator

Create a configurable rule-based rental recommendation calculator.

Collect:

- Event type
- Guest count
- Event duration
- Event dates
- Venue type
- Available setup space
- Existing restroom facilities
- Alcohol service
- Accessibility requirements
- Delivery ZIP code
- Additional requirements

Recommend suitable trailer categories and quantities.

Support multiple trailers for larger events.

Explain the reasoning behind recommendations.

Allow recommended selections to transfer into the availability search and checkout.

Validate recommendations against actual available inventory and operational capacity.

Keep recommendation rules configurable.

Clearly identify demonstration recommendations as illustrative until approved by the business owner.

Do not present unverified recommendations as established safety or accessibility standards.

## 13. Dynamic pricing and delivery distance

Create a centralized pricing engine.

Support:

- Base trailer rental prices
- Hourly pricing
- Full-day pricing
- Additional rental days
- Custom rental durations
- Base delivery fees
- Included mileage
- Additional per-mile charges
- One-way mileage
- Round-trip mileage
- Configurable delivery and pickup trip calculations
- ZIP code pricing zones
- Distance-based pricing tiers
- Maximum service radius
- Weekend surcharges
- Holiday surcharges
- Cleaning fees
- Optional add-ons
- Discounts
- Promotional codes
- Configurable taxes

Use ZIP codes for preliminary delivery estimates.

Require the full delivery address before calculating final standard checkout pricing.

Prepare Google Maps Geocoding and Routes API integrations.

Calculate driving distance from a configurable dispatch address in Riverside, California.

Do not use straight-line distance for final delivery pricing.

Allow administrators to configure delivery pricing formulas without changing source code.

Support flat-rate, mileage-based, zone-based, and custom delivery pricing.

Allow customers outside the standard service area to request a custom quote.

Use a mock distance provider during development.

Clearly distinguish estimated distance and pricing from verified route calculations.

Do not invent actual Sunset Luxury Rentals prices.

Preserve historical pricing snapshots for confirmed reservations.

Use integer cents for monetary calculations.

Apply consistent rounding rules.

Recalculate and validate final pricing on the server before initiating payment.

Never trust client-submitted prices.

## 14. Confirmed business payment policy

The existing business FAQ states:

A 30% non-refundable deposit is required to reserve a date, with the remaining balance due seven days before delivery.

Implement these as configurable business settings with default values of:

- Deposit: 30%
- Remaining balance: 70%
- Balance deadline: seven days before delivery

Clearly disclose the non-refundable deposit policy before payment.

Allow customers to review and accept applicable rental terms.

Display:

- Rental subtotal
- Delivery fees
- Additional charges
- Discounts
- Applicable taxes
- Total price
- Deposit due today
- Remaining balance
- Remaining balance due date

Provisionally require full payment for reservations made within seven days of delivery.

Make this rule configurable and document it as requiring business-owner approval.

Support authorized custom payment terms for administrative orders.

## 15. Customer checkout and booking

Create a responsive multi-step checkout experience:

1. Select event and rental dates.
2. Check availability.
3. Select one or multiple trailers.
4. Enter delivery address.
5. Calculate delivery distance and pricing.
6. Enter customer and event information.
7. Select eligible delivery and pickup options.
8. Review itemized pricing.
9. Review and accept rental terms.
10. Pay the required deposit or full balance.
11. Receive reservation confirmation.

Support two configurable booking modes:

- Request-to-book requiring administrative approval
- Instant booking following successful payment and availability validation

Default to simulated payments during development.

Keep live booking disabled until business requirements and production integrations are approved.

Create temporary inventory and operational capacity holds during checkout.

Use configurable hold expiration times.

Release expired or abandoned holds safely.

Do not allow pending quotes to reserve inventory indefinitely.

Support multiple physical trailers within a single reservation.

## 16. Stripe integration

Prepare Stripe Checkout integration for secure payments.

Support:

- Initial deposit payments
- Full payments
- Remaining balance payments
- Private payment links
- Payment receipts
- Payment history
- Failed payments
- Authorized refunds
- Payment status synchronization

Do not collect or store raw credit card information.

Use verified Stripe webhooks to confirm payment status.

Never confirm a real reservation solely because a customer reaches a successful checkout redirect.

Implement idempotency and duplicate webhook handling.

Use transactional inventory and capacity allocation.

Handle delayed payment confirmations, expired holds, and payment conflicts safely.

If payment succeeds but a reservation cannot be confirmed, flag the transaction for reconciliation and implement an appropriate recovery or refund workflow.

Provide optional Stripe test-mode integration.

Do not activate live payment processing without explicit authorization.

## 17. Administrative custom orders

Allow administrators to create special orders independently of the public checkout process.

Support:

- Creating or selecting a customer
- Selecting rental dates
- Entering event information
- Selecting physical trailers
- Selecting delivery and pickup options
- Adding custom services
- Adding custom invoice line items
- Overriding standard rental prices
- Overriding delivery charges
- Waiving fees
- Percentage discounts
- Fixed-dollar discounts
- Complimentary items
- Negotiated rental packages
- Custom deposit percentages
- Custom payment deadlines
- Custom payment terms
- Internal administrative notes
- Customer-facing notes

Support discounts for returning customers, friends and family, churches, nonprofit organizations, corporate partnerships, and other negotiated arrangements.

Custom pricing must not modify standard public pricing.

Record:

- Original price
- Adjusted price
- Discount amount
- Discount reason
- Administrator responsible for the adjustment
- Adjustment date

Require appropriate administrator authorization for pricing and payment overrides.

Do not allow pricing overrides to bypass physical inventory or operational capacity constraints.

Allow administrators to duplicate previous orders.

## 18. Custom quotes and private checkout links

Allow administrators to save custom orders as:

- Draft orders
- Quotes
- Pending reservations

Generate branded custom quotes and invoices.

Allow administrators to:

- Preview quotes and invoices.
- Edit drafts.
- Configure quote expiration dates.
- Send personalized offers by email.
- Generate secure private checkout links.
- Resend payment links.
- Record offline payments.
- Review payment history.
- Track outstanding balances.

Private checkout links must allow customers to:

- Review their personalized order.
- Review rental dates and selected trailers.
- Review negotiated pricing.
- Review discounts.
- Review payment terms.
- Accept applicable rental terms.
- Pay the required deposit or remaining balance.

Customers must not be able to modify administrator-approved prices through private checkout links.

Use secure, unguessable, revocable access tokens and appropriate expiration rules.

Do not expose unrelated customer records.

Allow administrators to optionally create expiring inventory and operational capacity holds while customers consider quotes.

Revalidate availability before accepting payment.

Use the same reservation and payment services for public bookings and custom orders.

## 19. Reservation and order management

Support statuses including:

- Draft
- Inquiry
- Quote created
- Quote sent
- Quote accepted
- Pending approval
- Deposit pending
- Confirmed
- Scheduled
- Delivered
- Completed
- Cancelled
- Declined
- Expired

Track payment status independently from reservation status.

Support administrative orders for customers who book by phone, email, social media, or other external channels.

Allow administrators to search, filter, sort, and update records.

Include appropriate confirmation dialogs and validation.

Maintain historical reservation and pricing information.

Ensure confirmed public and administrative reservations immediately affect availability.

## 20. Invoicing

Create professional branded invoices containing:

- Business information
- Customer information
- Unique invoice number
- Event information
- Rental dates
- Delivery address
- Rental line items
- Delivery charges
- Additional fees
- Discounts
- Taxes
- Total amount
- Deposit received
- Outstanding balance
- Payment status
- Due date
- Payment terms

Support:

- Draft invoices
- Invoice previews
- Printable invoices
- Browser print-to-PDF
- Custom invoice line items
- Private payment links
- Invoice email delivery
- Offline payment recording
- Payment history

Prepare Stripe Invoicing integration for production.

Automatically generate appropriate invoice records when reservations are confirmed.

Preserve historical invoice records after payment.

Use appropriate credits, adjustments, or replacement invoices rather than silently changing paid invoices.

## 21. Automated email communications

Create branded React Email templates for:

- Contact inquiry confirmation
- New inquiry administrator notification
- Quote ready
- Custom offer
- Private checkout link
- Reservation confirmation
- Deposit receipt
- Invoice delivery
- Upcoming balance reminder
- Balance due notification
- Overdue payment notification
- Full payment confirmation
- Upcoming delivery reminder
- Rental completion
- Thank-you email
- Customer review request

Create a centralized email service.

Provide a simulated email provider and email preview interface.

Prepare Resend integration.

Maintain email activity records and delivery status.

Prepare scheduled reminder jobs with retry handling and duplicate-send prevention.

Do not claim simulated emails have been delivered.

Do not send real customer emails during development.

Do not automatically charge saved payment methods without appropriate customer authorization.

## 22. Administrative dashboard

Create a professional responsive management portal.

Organize navigation into:

Overview:

- Dashboard
- Calendar

Sales:

- Orders
- Quotes
- Invoices
- Payments
- Customers

Operations:

- Trailer inventory
- Staffing
- Daily capacity
- Maintenance

Business:

- Pricing
- Email activity
- Reports
- Settings

Provide quick actions for:

- Create custom order
- Create quote
- Create invoice
- Block availability
- Adjust daily staffing
- Adjust operational capacity
- Manage trailer inventory
- Update pricing

Display upcoming reservations, operational conflicts, outstanding balances, and payment deadlines.

Include loading states, empty states, validation messages, and error handling.

## 23. Business analytics

Use Recharts for appropriate visualizations.

Display:

- Monthly revenue
- Deposits collected
- Outstanding balances
- Upcoming reservations
- New inquiries
- Quote conversion rates
- Trailer utilization
- Revenue by trailer category
- Upcoming payment deadlines
- Discounts issued
- Daily operational capacity
- Staffing capacity utilization

Use meaningful calculations derived from application data where possible.

Clearly distinguish demonstration metrics from real business information.

## 24. Database architecture

Create Supabase-compatible SQL migrations and seed data.

Include appropriate tables for:

- Business settings
- Administrator profiles
- Customer records
- Trailer categories
- Physical trailers
- Rental duration rules
- Inquiries
- Quotes
- Quote items
- Orders
- Order items
- Reservations
- Reservation items
- Reservation holds
- Availability blocks
- Operating hours
- Delivery and pickup windows
- Staffing defaults
- Staffing date overrides
- Crew capacity
- Transportation capacity
- Daily operational limits
- Maintenance records
- Pricing rules
- Delivery pricing zones
- Pricing snapshots
- Discounts
- Invoices
- Invoice items
- Payments
- Private checkout tokens
- Email activity
- Audit logs

Use appropriate primary keys, foreign keys, indexes, constraints, and transactional operations.

Avoid redundant sources of truth between orders, quotes, reservations, invoices, and payments.

Define clear relationships and lifecycle transitions.

Prepare an entity relationship diagram or database architecture documentation.

## 25. Authentication and security

Prepare Supabase authentication and row-level security policies.

Separate public and administrative data access.

Protect administrative routes.

Require appropriate authorization for sensitive operations.

Validate all sensitive operations on the server.

Protect customer information.

Never expose:

- Supabase service-role keys
- Stripe secret keys
- Private mapping credentials
- Resend API keys
- Private customer records
- Internal administrative notes

Provide an .env.example file.

Exclude real credentials from source control.

Use secure private checkout tokens.

Prepare appropriate rate limiting, input validation, audit logging, and webhook verification.

Keep the demonstration operational without external credentials.

Clearly document any security limitations of mock mode.

## 26. Architecture and service providers

Create centralized service interfaces for:

- Inventory
- Availability
- Rental duration
- Staffing
- Operational capacity
- Pricing
- Distance calculation
- Customers
- Quotes
- Orders
- Reservations
- Payments
- Invoices
- Emails

Provide mock implementations for local development.

Prepare production adapters for external integrations.

Use a shared persistent mock data store so changes made through the administrative dashboard are reflected in the customer-facing experience.

Ensure public and administrative workflows use the same business rules.

Document mock-mode persistence, concurrency, and security limitations.

Keep business logic separate from UI components.

Use centralized TypeScript models and validation schemas.

Avoid duplicating pricing and availability logic across components.

## 27. Responsive design and accessibility

Verify layouts at:

- 375px mobile
- 768px tablet
- 1024px laptop
- 1440px desktop

Include:

- Responsive navigation
- Mobile-friendly calendars
- Accessible forms
- Keyboard navigation
- Appropriate color contrast
- Responsive tables
- Consistent buttons and inputs
- Loading states
- Empty states
- Error states
- Clear validation messages

Avoid horizontal overflow.

Use a consistent reusable design system across the application.

## 28. Automated testing

Create unit and integration tests covering:

- Date-range overlaps
- Single-day rental restrictions
- Hourly rental restrictions
- Multi-day reservations
- Multiple rentals per day when enabled
- Physical trailer availability
- Trailer-category inventory
- Business-wide blackout dates
- Individual trailer blackout dates
- Maintenance restrictions
- Temporary reservation holds
- Staffing capacity
- Delivery crew capacity
- Daily job limits
- Daily trailer delivery limits
- Delivery and pickup capacity
- Individual date overrides
- Unlimited job capacity
- Multiple trailers within one job
- Mileage pricing
- Delivery zones
- Discounts
- Taxes
- Deposit calculations
- Balance due dates
- Custom invoice calculations
- Payment status transitions
- Private checkout links
- Reservation conflicts
- Duplicate payment events

Create Playwright end-to-end tests for the following scenarios.

Scenario A: Standard public booking

1. Customer selects an available date.
2. Customer selects a trailer.
3. Customer enters a ZIP code and delivery address.
4. Application calculates estimated pricing.
5. Customer completes simulated deposit payment.
6. Reservation appears in the administrative dashboard.
7. Inventory and operational capacity update.
8. Invoice and email activity records are generated.

Scenario B: Operational capacity

1. Six physical trailers are available.
2. Administrator limits the business to two trailer deliveries.
3. Two eligible reservations are confirmed.
4. Additional reservations are prevented despite remaining inventory.
5. Administrator increases capacity.
6. Additional eligible reservations become available.

Scenario C: Administrative blackout

1. Administrator blocks a weekend for vacation.
2. Public availability reflects the blackout.
3. Administrator removes the blackout.
4. Eligible inventory becomes available again.

Scenario D: Custom order

1. Administrator creates a customer.
2. Administrator creates a custom order.
3. Administrator selects rental dates and trailers.
4. Administrator applies a special discount.
5. Administrator waives or adjusts delivery fees.
6. Administrator generates a custom invoice.
7. Administrator creates a private checkout link.
8. Customer completes simulated payment.
9. Reservation is confirmed.
10. Public availability updates.

Scenario E: Multi-day rental

1. Customer reserves a trailer across multiple days.
2. Delivery capacity is consumed on the delivery date.
3. Physical inventory remains unavailable throughout the rental.
4. Pickup capacity is consumed on the pickup date.
5. Cleaning and turnaround restrictions are applied.
6. The trailer becomes eligible for subsequent reservations.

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

## 30. Unverified business requirements

The following must remain configurable until confirmed by the business owner:

- Actual trailer categories and quantities
- Actual trailer specifications
- Standard rental duration
- Whether a trailer may be rented multiple times per day
- Delivery and pickup procedures
- Cleaning and turnaround requirements
- Staffing requirements
- Employees required per delivery crew
- Towing vehicle availability
- Daily job limits
- Daily delivery and pickup limits
- Actual rental prices
- Delivery mileage calculation
- Dispatch address
- Maximum service radius
- Weekend and holiday pricing
- Applicable taxes
- Cancellation and rescheduling policies
- Late payment procedures
- Instant booking versus administrative approval
- Full-payment requirements for last-minute bookings

Do not hardcode unverified business assumptions.

Use clearly identified demonstration values.

## 31. Final deliverables

Deliver a complete runnable repository containing:

- Application source code
- package.json
- Package lockfile
- Configuration files
- Reusable components
- TypeScript models
- Validation schemas
- Mock data
- Database migrations
- Seed data
- Environment variable template
- Unit tests
- Integration tests
- Playwright tests
- PROJECT_SPEC.md
- AGENTS.md
- DEVELOPMENT_PLAN.md
- TASKS.md
- ASSUMPTIONS.md
- README.md
- Known limitations
- Production integration instructions
- Deployment instructions

Provide npm scripts for:

- Development
- Linting
- Type checking
- Unit testing
- End-to-end testing
- Production builds

The application should run locally using:

npm install

npm run dev

If supported by the environment, provide a ZIP archive excluding node_modules, .next, real environment secrets, and unnecessary build artifacts.

## 32. Initial execution instructions

Treat this entire prompt as the definitive master project specification.

Save it in PROJECT_SPEC.md.

Review all requirements and establish an architecture that accommodates future implementation phases.

Create the required planning and documentation files.

Begin implementing Phase 1 only.

Run the relevant verification commands, resolve errors, and summarize:

- Completed functionality
- Files created or modified
- Actual verification results
- Remaining requirements
- Known limitations
- Recommended next steps

Do not proceed to Phase 2 until instructed.

Do not discard, simplify, or contradict future requirements because they are outside the current implementation phase.

Prioritize maintainability, responsiveness, and functional business workflows.

Begin implementation.