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



## Phase 1 reference decisions

The three photographed categories use screenshot dimensions, capacity guidance and starting rates. Confirm these and the 20-mile inclusion before publication. Accessible inventory, setup and compliance information are unknown. No testimonials, contact details or real stock counts were inferred. FAQ copy summarizes supplied materials. The deposit policy in section 14 is confirmed. Full payment within seven days remains provisional. One rental per physical unit per local day is a future demo default only.

## Phase 2 demonstration settings

Six sample physical assets represent two 2-stall, two 3-stall, one 4-stall and one accessible trailer. These quantities do not imply confirmed stock or accessibility certification. The default custom event minimum is 60 minutes. Search accepts a span of up to 365 calendar days. The example requires 24 hours of delivery notice. One unit can serve one rental per Pacific event day unless repeat use is enabled. Demo service hours are provisionally 07:00–midnight, allowing one hour to collect a trailer starting as late as 11 PM. The team estimates arrival 180 minutes before event start and collects after the event. Confirm this lead and service hours with the owner. Set settings.arrivalLeadMinutes in the mock store to change the estimate. Removing this setting restores internal fixed scheduling windows. The demo reserves one hour per movement, including setup on delivery, then 60 minutes cleaning and 30 minutes turnaround after pickup.

Three jobs per delivery day, four units delivered and four collected per day, six employees in three two-person crews, three towing vehicles, two outbound and two inbound trips per crew, and three simultaneous movements are illustrative limits. Each unit consumes a separate crew and vehicle during each trip. Counts are pooled, without named assignments or geographic travel modeling. A job has a common pair of windows for all its units. Confirm all defaults before live use.


## Phase 3 assumptions superseding earlier scheduling examples

Public rentals use an event start time without a promised end time. Internally the last rental date runs through midnight. Provisional pickup starts at 07:00 Pacific the next day, configurable via settings.provisionalPickup in the mock inventory. This consumes pickup capacity and keeps the unit busy through collection, cleaning and turnaround, without adding a rental day. Actual pickup must be agreed with the customer. The demo can conservatively decline a date when the following morning is blocked. A customer-facing duration band influences sizing only.

All of the following values are illustrative and require owner approval. Wedding demand is multiplied by 1.10, festivals by 1.15, alcohol service by 1.15, extended use by 1.25, short use by 0.95 and existing facilities by 0.90. Round the combined target up. The venue field informs follow-up and site advice. Length is a coarse filter without maneuvering or clearance allowances. Access needs or other special requirements route to manual review.

ZIP distances are synthetic. The sample uses 20 included miles, $4 per additional mile, one trip multiplier and a 120-mile cutoff. Additional days cost 60% of base per day. A weekend start adds 5%, or a listed holiday adds 10% instead. Generator and attendant cost $125 and $200 per order. Cleaning and tax default to zero for testing. SUNSET10 and SAVE50 are fictional. The confirmed deposit is 30% non-refundable, with the remainder due seven calendar days before delivery. Full payment at or inside seven days is provisional. No pricing or tax setting represents a verified business offer.

## Phase 4 owner policy and demo limitations

The confirmed threshold is more than 100 miles from Riverside. Precisely 100 miles remains eligible for standard pricing subject to all other constraints. This replaces the previous mock cutoff of 120 miles. We use estimated one-way driving miles before applying trip multipliers. Confirm the dispatch address and routing provider before production. Unknown distances require manual review as a precaution. The custom price field is interpreted as a total for the requested order, not an extra mileage charge. Confirm this interpretation before billing. No amount is collected. Roles, approvals, editable rates and uploaded content are local mock data.

## Phase 5 assumptions

Only 2-, 3- and 4-stall categories are active. Fresh mock stores contain two 2-stall, two 3-stall and one 4-stall units. Operators can add more of these categories. The old sixth illustrative unit is archived, not converted into a different category. The booking mode defaults to instant simulation with a 15-minute hold. Approval mode requires customer payment after owner approval. The same hold expiration applies throughout approval. The simulation uses California addresses, Pacific dates, the existing 30% non-refundable deposit policy and provisional full payment inside the seven-day window. A simulated failure retains an unexpired hold for retry. No automatic refunds or cancellations of paid reservations occur.


## Phase 6 demo boundaries

- A quote expires after its selected Pacific calendar day. A new link on a confirmed invoice lasts seven days. Temporary holds use the configured checkout minutes and end no later than quote expiry. An expired hold leaves the offer subject to a fresh availability check.
- Dollars are entered as line totals. Overrides apply per trailer category for the base rental line. Additional days and weekend adjustments use list rates. Services with no price are complimentary. The discount applies before simulated tax. An all-inclusive package applies a final adjustment after estimated tax. Review actual tax treatment before deployment.
- The default deposit is 30 percent. On or after the balance deadline the entire remaining amount is due. Initial offline payment must cover the required amount. Subsequent offline payments can be partial. The owner attests to terms for offline orders. No real refund, credit note or accounting sync is implemented.
- Public and custom checkout confirmations create invoices. Calendar-only dispatch entries lack billing information and do not. Service stages are owner-entered. Existing contacts come from local bookings and orders. Distant approvals match email, ZIP, event date and any approved total.
- Payment links and email previews contain sensitive bearer tokens in local test storage. Use fake data only. No hosting or production access controls are implied. The website editor role has no access to sales actions.

## Phase 7 demo metrics and contact identity

Collected totals use receipts on noncancelled invoices. Outstanding sums those invoices’ remaining balances. These are all-time mock amounts. Cancelled invoices keep their historical receipts for review. Upcoming rentals counts confirmed bookings before pickup ends. Upcoming jobs also includes manual schedule entries. Open leads counts distinct email addresses without an invoice or a Closed follow-up stage.

The local contact directory groups inquiries, delivery reviews, reservations and orders by lowercased email. An invoice makes a contact a customer even if cancelled later. Shared addresses and changed email addresses can merge or split contacts incorrectly. Stage, next date and the current private note are saved per address. There are no automated reminders, role-proof access controls, email sends or production customer records.
