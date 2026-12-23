# Sunset Luxury Rentals
Use Node 24 and npm ci. Start with npm run dev -- --webpack -H 127.0.0.1 -p 3002 and open http://127.0.0.1:3002. No credentials required.

## Phase 7 private demo

Follow [the five-minute walkthrough](DEMO.md). Open the owner dashboard to load fictional rentals once on a fresh installation. The sample set needs the original unit IDs and sufficient capacity. Existing jobs remain in place. Use Customers & leads to view inquiries, customer history, private notes and follow-up dates. Demo data persists under .mock on this computer. Use fictional data only.


## Phase 6 demo walkthrough

Run npm run dev -- --webpack -H 127.0.0.1 -p 3002 on Node 24 after npm ci. Open http://127.0.0.1:3002/admin and choose Open as owner. Use fictional information only. The mock role selector is available to anyone using the local demo.

1. Choose Custom orders → New custom order → Fill with sample details. The example selects a physical 2-stall unit for a wedding and applies a returning customer discount. Choose another date or trailer if it is unavailable. Alternatively pick an existing contact or enter new details. Use Delivery reviews first for distant or unknown routes.
2. Enter optional setup lead and provisional pickup, services, negotiated charges, a reason and terms. Use Save draft and preview. Review the totals. Drafts do not reserve trailers. Edit a draft or duplicate an order to start another.
3. Create quote link with an optional temporary hold, or Reserve pending deposit for a held order. Simulate email logs a preview in Email activity. Use View as customer or copy the link to another browser on the same computer. Keep this link private. Revoking it also releases an unconfirmed hold.
4. Review the event, arrival, invoice items and payment schedule. Accept terms and simulate the deposit. Reopening the link shows the invoice and allows a remaining balance payment. Refresh the owner panel to see the reservation in Online bookings, the calendar and Invoices.
5. For a phone payment use Add offline payment, enter the amount, confirm receipt and record it. Use Print or save PDF on the document. Turn off browser print headers and footers to keep private URLs off paper. Use a link from Invoices for a confirmed public booking.
6. Check an invoice after payment. Payment history stays attached. Cancel from Online bookings to release units and disable checkout. No money is refunded or sent. To repeat the demo use Duplicate order and pick an available date.

These pages use a shared local mock store. No real email, payment processor, Google or QuickBooks connection is active. The archive excludes local orders, links and sessions. In a fresh copy start at step 1.

## Verification and preview

Use npm ci for a clean locked installation. Run npm run lint, npm run typecheck, npm test and npm run build. Install a browser with npx playwright install chromium or set PW_CHANNEL to msedge if Edge is installed. Run npm run test:e2e after building. Playwright launches a production server on localhost port 3422. Run npm start for a manual production preview.

## Where to edit

- app/page.tsx and app/layout.tsx define the landing page and shared shell. app/[...path]/page.tsx resolves the public pages and returns 404 for unknown paths.
- app/style.css contains responsive styles. app/ui/button.tsx uses the shadcn/ui Slot and CVA button pattern with local brand styling. Manrope is bundled locally. Font Awesome CSS loads once in the layout.
- lib/brand.ts and lib/business.ts contain identity, service regions, reference rates in cents, demo categories, articles and FAQ copy. lib/forms.ts validates search and mock inquiries.
- The supplied website captures in public are displayed through CSS crops. Replace them with original licensed photos and a transparent logo before launch. Carousel arrows baked into the captures are not controls. The generated sunset scene is illustrative.

## Demo limits

Use fictional details. Date and ZIP travel in query parameters, and website inquiries are saved locally in the owner directory. Delivery review requests do persist in the local mock store. No authentication, database, analytics, live bookings, payments or live email. Noindex is not access control. Keep preview hosting private. See ASSUMPTIONS.md and PROJECT_SPEC.md sections 7–28 for outstanding rules. Transactional screens are scheduled in DEVELOPMENT_PLAN.md.

## Deployment path

For a private preview, install locked packages on Node 24, run the checks above, build and serve with npm start behind access control. Never expose this demo as a live booking site. In Phase 8 deploy reviewed Supabase migrations and seed fixtures into an isolated project, require RLS and test concurrent capacity allocation. In Phase 9 configure server-only Stripe test keys and signing secret, restricted Google Geocoding and Routes credentials, and Resend sandbox credentials. Verify webhook retries, payment reconciliation, email previews and mock fallback before switching adapters. Require owner approval, security review, backups and restore testing before production. No live provider configuration is consumed through Phase 5.



## Phase 2 walkthrough

Open /availability or search from the homepage. Enter your rental dates and event start time, then apply filters. No end time is required. The demo estimates arrival three hours before the event. Request a custom quote for times outside service hours. Selecting a day moves the entire event by the same number of calendar days. Click the month arrows to browse. Pick trailer quantities and optional services. The summary at the bottom updates immediately. Submit for a quote opens the contact step. Quote requests accept combinations for manual review even when the calendar has no match. Viewing the calendar or requesting a standard quote creates no hold.

Only applied choices are carried in URLs. Unsubmitted field changes can be lost on navigation. Unsubmitted quantity edits are local to the page. Use the finder for guest-based recommendations. Delivery estimates use ZIP prefixes. The demo uses server-rendered snapshots. Refresh to see changed availability. Use fictional data only.

### Local inventory

First access creates .mock/inventory.json outside the public directory. The server requires a writable project directory. To reset the sample dates, stop the server and rename the file as a backup. The next visit generates a fresh fleet. To experiment locally, edit settings in this trusted JSON while stopped, then reload. The seed in lib/rentals/store.ts applies only at initialization. Use the Store type in lib/rentals/engine.ts as the schema. Never commit this file or enter actual customer information.

Relative to initialization, day +4 has an existing reservation, +5 has a one-job and one-delivery limit, +6 has a hold expiring 30 minutes after initialization, +7 is closed, +9 has one unit under maintenance and +11 blocks the four-stall category. Sundays allow two deliveries. To demonstrate capacity, change settings.limits.deliveries to 2 and try three trailers in one job. Changing jobs to null removes only the job limit. Date overrides take precedence over weekly and default values.

The mock store is a shared local fixture, with no multi-process locking, access control, transactional writes or migration system. The allocation function returns a proposed job and never persists a customer request. Phase 4 adds local admin writes. Simulated checkout and online reservations are available in Phase 5. No Stripe, mapping, database or email services are contacted.

## Live preview

Open http://127.0.0.1:3002 while the workspace development server is running. Use this address for ongoing edits. The port 3000 tab may be serving a separate copy. Next.js refreshes the preview as source files change. If the preview stops, open PowerShell in this project directory (the folder containing package.json) and run:

    npm.cmd run dev -- --webpack -H 127.0.0.1 -p 3002

Leave that window open. The address is local to this computer. You only need npm install for a fresh installation or dependency changes. Light and dark modes initially follow the device. The sun or moon button stores a preference in this browser for this address.



## Phase 3 walkthrough

Open http://127.0.0.1:3002/finder or choose Find Your Perfect Trailer on the homepage or catalog. Start with a fictional wedding, 220 guests, ZIP 92301 and a future date. Try Corporate event or All night to explore the effect of the rules. Only the start time is requested. The end date follows the start until a separate rental end date is chosen. For a single event extending past midnight, keep the same rental date and select All night. Confirm pickup separately.

Choose Review availability to carry the recommended quantities and dates into the shared calendar. Change quantities, extras or a promo code to update the estimate automatically. Use SUNSET10 for a sample 10% off or SAVE50 for $50 off. Only one promo applies. ZIP 92505 is within the mock mileage allowance, 92301 adds mileage, and 93002 or an unknown ZIP needs a custom quote. Accessibility needs and unspecified extras require review. The active catalog contains only 2-, 3- and 4-stall trailers. The quote form carries the selections into an editable form and saves the inquiry locally without sending external email.

The finder and calendar use URL parameters for applied choices, including event preferences, ZIP and requested services. Use fictional details only and avoid sharing private information. The finder alone does not create a booking. Phase 5 checkout saves demo contact details and a simulated payment record. Date status colors remain visible under the selected outline. The theme transition takes 200 ms and respects reduced motion.


## Phase 4 owner walkthrough

Visit http://127.0.0.1:3002/admin and choose Open as owner. The editor role is limited to draft and preview actions. These are local demonstration roles, selectable by anyone on the machine. Use only on loopback HTTP with fictional data. Never expose this server on the internet. The public site deliberately has no admin navigation link.

1. Overview shows upcoming work, operating conflicts and planned trailer movements. Select a date to edit its limits. Calendar shows confirmed jobs, active holds, pending delivery reviews and blocks in month, week, day and list views. Select an event to manage it or a date to add a restriction.
2. Reservations takes a demo event label, ZIP, rental dates, start time and individual unit assignments. Editing a sample hold converts it into a confirmed local job. Cancel and release removes its mock allocation. No payment, invoice or email is generated. Reload the public calendar to see availability changes.
3. Closures & maintenance supports full business, category and individual blocks. The end is exclusive. For a weekend use Saturday midnight through Monday midnight. Weekly repetitions form a single editable series of up to 52 occurrences. Enter a private reason, including maintenance, vacation or staff shortage.
4. Staffing & capacity lets you load global, weekday or date settings. Load a schedule before editing it. Blank overrides inherit the next level. Enter unlimited for the jobs field only. Use zero to stop that activity. Previously confirmed work stays in place and conflicts appear in the owner portal. Adjust arrival lead, setup, booking notice, collection time and provisional pickup separately.
5. Trailer inventory manages physical IDs, categories, maintenance, cleaning and turnaround, internal notes and active status. Use deactivation for retirement. Pricing edits base, flat, mileage, zone and tier fees plus cleaning and optional services. Save and reload the customer estimate to see the new rates.
6. Website editor changes the headline, introduction, button color, contact details, regions, FAQs, homepage banner, trailer photos and descriptions. Select a PNG, JPEG or WebP up to 4 MB per image and enter alt text. Use Save & preview to see the draft in this browser, then select Mobile or Desktop and choose a page. Exit draft preview to return to the published site. Save before publishing. Only the owner can publish or restore one of ten prior versions. Restore replaces the draft as well. Preview mode applies to the current browser session, so use a separate browser profile to check the public version.

### Representative approval

Try /availability?date=2099-06-03&zip=92001&two=1&review=1 to simulate 101 miles. ZIP 92000 simulates precisely 100 miles. Unknown ZIP distances also require review. Use Speak with a representative and submit fictional contact information. Save the returned private URL and refresh it after an owner responds in Delivery reviews. The URL acts as a bearer link. No email or text is sent. The sample DEMO-101 item is provided for practice.

Owners may confirm delivery, deny it, or specify a custom total in dollars for that request. The reply is customer visible. Approval alone does not reserve stock. Select the matching approval in Reservations for a nonstandard ZIP. The demo matches by ZIP and event start date and prevents reuse across active jobs. Verify the actual customer, full route, price and scope manually. Final address verification and real transactions are not part of this phase.

### Local storage and testing

The server writes inventory, settings, reservations, review requests, revisions and website versions to .mock/inventory.json. Media and local role tokens are in the same non-public directory. Back up the whole directory before resetting. Playwright uses a separate .mock-test subdirectory per run. Neither directory belongs in an archive. Stored images are retrieved by unique URLs. There is no garbage collection for superseded uploads. The local mock uses revision checks and atomic file replacement, without distributed locking or production authorization. Customer status links do not expire automatically. Keep this demonstration private.



## Phase 5 checkout walkthrough

1. Open http://127.0.0.1:3002/availability and choose a future date, event start time and ZIP 92505. Select one or more trailers. The live selection now contains only 2-, 3- and 4-stall models. A regular quote remains available as an alternative to checkout.
2. Choose Continue to checkout. Use fictional details such as Jamie Sample, jamie@example.com, 951-555-0100 and 123 Sample Street, Riverside, CA. The mock distance provider requires a complete address but uses its ZIP fixture for mileage. No external geocoding occurs. Unknown zones and trips over 100 miles remain in the representative workflow. The editor can change rates without changing existing booking snapshots.
3. Select Hold and review. The default 15-minute hold reserves the assigned units and operating resources. The review shows the service schedule, expiration in Pacific time, itemized estimate and non-refundable deposit. Read the terms and check the box. Test a declined payment and retry or choose Simulate payment. There are no card fields and no funds move. The confirmation page shows a reference and balance. Save the URL for use in this browser for up to 24 hours.
4. In another tab open http://127.0.0.1:3002/admin and choose Open as owner. Refresh Overview, Calendar or Reservations to see the assigned units and dates. Online bookings shows contact information, payment status, outstanding balance, service notes and booking history. Confirmed bookings can be cancelled. Cancellation releases inventory and retains the payment record without automatically refunding it.
5. To require approval, open Online bookings and choose Owner approval before payment. Set hold length between 1 and 1440 minutes and save. New requests stay pending until approved, declined or expired. Approve for payment in the admin panel, then refresh the customer status page in the original browser. Approval never takes payment and does not reset the hold timer. Return to instant mode for the default flow.

Customers can release an unpaid hold and revise the selection. Expired holds stop counting at their deadline even without an active browser. If rates, availability or operating conditions change, a conflicting payment is blocked. Release the hold and retry with current terms. Refresh already-open pages to see changes.

### Checkout limitations

This is local software for fictional test data. It is not a payment processor. No Stripe calls, card data, real refunds, emails, automatic balance collection, invoicing or external customer accounts are included. Do not enter actual personal information. The .mock directory can contain contact details, addresses, payment simulations and browser access tokens in plain text. Keep it private. Owner access remains a selectable local demo role. The simulated data store is intended for one server process. Production deployment requires authenticated staff, atomic database allocation, verified route calculations, retention controls and payment reconciliation.

## Delivery ZIP correction

On the checkout contact screen, change the California ZIP directly. Try Corona with 92505, then 92879. A valid pair refreshes the estimate without clearing the form. The server independently recalculates pricing at hold and payment. An unpriced route or one beyond 100 miles needs representative review. City matching uses the offline zipcodes package with an Irwindale alias for 91706. Some valid alternate city names may require a custom quote. Street addresses and actual road miles are not verified. All distances and fees in the demo are illustrative.
