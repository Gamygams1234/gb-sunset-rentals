import { checkCity } from "./postal";
import { assignment as negotiated } from "../sales/service";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { DB } from "../admin/data";
import { allocate, type Job } from "./engine";
import { mockDistance, pricing, type DistanceProvider } from "./pricing";
import { parse, total, type RequestData } from "./request";
import { localDate, minute } from "./time";

export const customerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(200),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9()+ .-]{10,25}$/)
    .refine((s) => s.replace(/\D/g, "").length >= 10),
  street: z.string().trim().min(5).max(150),
  city: z.string().trim().min(2).max(80),
  state: z.literal("CA"),
  zip: z.string().regex(/^\d{5}$/),
  notes: z.string().trim().max(600).default(""),
});
type Customer = z.infer<typeof customerSchema>;
type Bill = NonNullable<ReturnType<typeof pricing>>;
export type Booking = {
  id: string;
  token: string;
  nonce: string;
  customer: Customer;
  cart: RequestData;
  bill: Bill;
  created: number;
  expires: number;
  mode: "instant" | "request";
  status:
    | "Pending approval"
    | "Payment due"
    | "Confirmed"
    | "Declined"
    | "Released"
    | "Expired"
    | "Cancelled";
  payment: "Unpaid" | "Failed" | "Deposit paid" | "Paid";
  paid: number;
  attempts: number;
  accepted?: number;
  confirmed?: number;
  assignment: Job;
};
export function active(b: Booking) {
  return b.status === "Pending approval" || b.status === "Payment due";
}
export function release(
  db: DB,
  b: Booking,
  status: "Declined" | "Released" | "Expired" | "Cancelled",
) {
  db.jobs = db.jobs.filter((j) => j.id !== b.id);
  b.status = status;
}
export function expire(db: DB, now: number) {
  for (const b of db.bookings)
    if (active(b) && now >= b.expires) release(db, b, "Expired");
}
// Full address required. The local simulator returns the ZIP fixture, never a verified route.
function priceFor(db: DB, q: RequestData, customer: Customer, now: number) {
  checkCity(customer.city, customer.zip);
  const provider: DistanceProvider = {
    lookup(zip, c) {
      if (
        zip !== customer.zip ||
        !customer.city ||
        !customer.street ||
        customer.state !== "CA"
      )
        return undefined;
      return mockDistance.lookup(zip, c);
    },
  };
  const bill = pricing(q, localDate(now), db.rates, provider);
  if (!bill || q.access !== "No" || bill.unknownPromo || !bill.amount)
    throw Error(
      "Check the promo code or contact a representative for this rental.",
    );
  return bill;
}
export function hold(db: DB, input: Record<string, unknown>, now: number) {
  expire(db, now);
  const nonce = z.uuid().parse(input.nonce);
  if (db.bookings.some((b) => b.nonce === nonce))
    throw Error("This form was already submitted. Open your current checkout.");
  const customer = customerSchema.parse(input);
  const result = parse({ ...input, window: "" }, localDate(now));
  if (
    !result.success ||
    !total(result.data) ||
    result.data.date < localDate(now) ||
    (input.accessible && Number(input.accessible) !== 0)
  )
    throw Error("Choose available trailers and valid dates.");
  const cart = result.data as RequestData;
  const bill = priceFor(db, cart, customer, now);
  const id = "SL-" + randomUUID().slice(0, 8).toUpperCase(),
    expires = now + db.checkout.minutes * minute;
  const assignment = {
    ...allocate(db, cart, now, id, expires),
    name: customer.name,
    zip: customer.zip,
  };
  const booking: Booking = {
    id,
    nonce,
    token: randomUUID(),
    customer,
    cart,
    bill,
    created: now,
    expires,
    mode: db.checkout.mode,
    status: db.checkout.mode === "instant" ? "Payment due" : "Pending approval",
    payment: "Unpaid",
    paid: 0,
    attempts: 0,
    assignment,
  };
  db.jobs.push(assignment);
  db.bookings.push(booking);
  return booking;
}
export function recheck(db: DB, b: Booking, now: number) {
  expire(db, now);
  const current = db.jobs.find((j) => j.id === b.id);
  if (!active(b) || !current || current.expires !== b.expires)
    throw Error("This hold is no longer active.");
  const offer = db.orders?.find((o) => o.id === b.id && !o.invoice);
  if (offer) {
    if (JSON.stringify(offer.bill) !== JSON.stringify(b.bill))
      throw Error("Quote changed");
    return negotiated(db, offer, now);
  }
  const sameUnits = db.units.filter((u) =>
    current.units.some((a) => a.id === u.id),
  );
  const next = allocate(
    { ...db, units: sameUnits, jobs: db.jobs.filter((j) => j.id !== b.id) },
    b.cart,
    now,
    b.id,
  );
  if (
    next.delivery.start !== current.delivery.start ||
    next.pickup.start !== current.pickup.start
  )
    throw Error("Service times changed. Release this hold and start again.");
  const bill = priceFor(db, b.cart, b.customer, now);
  if (JSON.stringify(bill) !== JSON.stringify(b.bill))
    throw Error(
      "Pricing changed. Release this hold and review a new estimate.",
    );
  return { ...next, name: b.customer.name, zip: b.customer.zip };
}
export function simulate(
  db: DB,
  b: Booking,
  now: number,
  terms: boolean,
  fail: boolean,
) {
  if (b.status === "Confirmed") return;
  if (!terms || b.status !== "Payment due")
    throw Error("Payment requires approval and accepted terms.");
  const job = recheck(db, b, now);
  b.attempts++;
  if (fail) {
    b.payment = "Failed";
    return;
  }
  b.accepted = now;
  b.confirmed = now;
  b.paid = b.bill.due;
  b.payment = b.bill.balance ? "Deposit paid" : "Paid";
  b.status = "Confirmed";
  b.assignment = job;
  db.jobs = db.jobs.map((j) => (j.id === b.id ? job : j));
}
export function adminBooking(db: DB, id: string, action: string, now: number) {
  expire(db, now);
  const b = db.bookings.find((x) => x.id === id);
  if (!b) throw Error("Reservation not found.");
  if (action === "approve" && b.status === "Pending approval") {
    recheck(db, b, now);
    b.status = "Payment due";
  } else if (action === "decline" && active(b)) release(db, b, "Declined");
  else if (action === "cancel" && b.status === "Confirmed")
    release(db, b, "Cancelled");
  else throw Error("This action is no longer available.");
}
