import { checkCity } from "../rentals/postal";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { DB } from "../admin/data";
import { customerSchema, simulate, type Booking } from "../rentals/checkout";
import { allocate } from "../rentals/engine";
import { add, instant, localDate, minute } from "../rentals/time";
import { parse, type RequestData } from "../rentals/request";
import { delivery, pricing } from "../rentals/pricing";
import { policy, catalog } from "../business";

type Receipt = { at: number; cents: number; method: string };
export type Order = {
  id: string;
  created: number;
  customer: Booking["customer"];
  cart: RequestData;
  bill: Booking["bill"];
  units: string[];
  status: string;
  terms: string;
  note: string;
  privateNote: string;
  reason: string;
  original: number;
  fields: Record<string, string>;
  audit: string[];
  expires: number;
  token?: string;
  invoice?: string;
  receipts: Receipt[];
  web?: boolean;
  review?: string;
  held?: number;
  stage?: string;
  arrival?: number;
};
export type Sales = {
  orders: Order[];
  outbox: {
    id: string;
    at: number;
    to: string;
    subject: string;
    body: string;
    link?: string;
  }[];
};
export const paid = (o: Order) => o.receipts.reduce((a, b) => a + b.cents, 0);
export const remaining = (o: Order) => o.bill.amount - paid(o);
export const payable = (o: Order, now: number) =>
  o.invoice || localDate(now) >= o.bill.deadline ? remaining(o) : o.bill.due;
export function mail(db: DB, o: Order, subject: string, now: number) {
  db.outbox.unshift({
    id: o.id,
    at: now,
    to: o.customer.email,
    subject,
    body:
      "Hello " +
      o.customer.name +
      ", " +
      subject.toLowerCase() +
      " for your " +
      o.cart.event.toLowerCase() +
      " on " +
      o.cart.date +
      ". " +
      o.note,
    link: o.token,
  });
}
export function sync(db: DB, now: number) {
  db.orders ??= [];
  db.outbox ??= [];
  for (const o of db.orders) {
    if (!o.invoice && o.status !== "Draft" && o.expires <= now)
      o.status = "Expired";
    if (o.expires <= now) delete o.token;
    if (o.held && o.held <= now) {
      db.jobs = db.jobs.filter((j) => j.id !== o.id);
      delete o.held;
    }
  }
  for (const b of db.bookings) {
    if (!b.confirmed) continue;
    let o = db.orders.find((x) => x.id === b.id);
    if (!o) {
      o = {
        id: b.id,
        created: b.created,
        customer: b.customer,
        cart: b.cart,
        bill: b.bill,
        units: b.assignment.units.map((u) => u.id),
        status: b.status,
        terms: policy,
        note: "",
        privateNote: "",
        reason: "Public checkout",
        original: b.bill.amount,
        fields: {},
        audit: [],
        expires: 0,
        receipts: [],
        web: true,
      };
      db.orders.unshift(o);
    }
    if (!o.invoice) {
      o.arrival = b.assignment.delivery.start;
      o.invoice = "INV-" + b.id;
      o.status = "Confirmed";
      delete o.held;
      if (b.paid)
        o.receipts.push({
          at: b.confirmed,
          cents: b.paid,
          method: "Simulated checkout",
        });
      mail(db, o, "Reservation confirmed", now);
      mail(db, o, "Invoice " + o.invoice, now);
    }
    if (b.status === "Cancelled") {
      o.status = "Cancelled";
      delete o.token;
    }
  }
}
function dollars(v: string) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v))
    throw Error("Use positive dollar amounts with up to two decimals.");
  return Math.round(Number(v) * 100);
}
function review(db: DB, o: Order) {
  if (delivery(o.cart.zip, db.rates) && !o.review)
    return checkCity(o.customer.city, o.cart.zip);
  const r = db.reviews.find(
    (x) =>
      x.id === o.review &&
      x.email.toLowerCase() === o.customer.email.toLowerCase() &&
      x.date === o.cart.date &&
      x.zip === o.cart.zip,
  );
  if (
    !r ||
    !["Confirmed", "Custom price"].includes(r.status) ||
    db.jobs.some((j) => j.id !== o.id && j.reviewId === r.id) ||
    (r.status === "Custom price" && r.price !== o.bill.amount)
  )
    throw Error(
      "Match a representative approval by email, ZIP, date and agreed total.",
    );
}
export function draft(
  db: DB,
  f: Record<string, string>,
  units: string[],
  now: number,
  old?: Order,
) {
  if (old && old.status !== "Draft")
    throw Error("Duplicate issued orders to make changes.");
  const customer = customerSchema.parse({ ...f, state: "CA", notes: "" });
  const today = localDate(now);
  const q = parse(
    {
      date: f.date,
      end: f.end || f.date,
      startTime: f.startTime,
      guests: f.guests,
      event: f.event,
      zip: f.zip,
      extra: f.extra,
    },
    today,
  );
  if (
    !q.success ||
    q.data.date < today ||
    !units.length ||
    new Set(units).size !== units.length
  )
    throw Error("Check dates and select physical trailers.");
  const cart = q.data as RequestData;
  for (const id of units) {
    const u = db.units.find((x) => x.id === id);
    if (!u || !catalog.some((c) => c.slug === u.category))
      throw Error("Unknown trailer");
    cart[u.category] = Number(cart[u.category]) + 1;
  }
  const localRoute = delivery(cart.zip, db.rates);
  const bill = pricing(
    cart,
    today,
    {
      ...db.rates,
      ...(!localRoute
        ? { base: 0, deliveryMode: "flat", flat: 0, maxMiles: 100 }
        : {}),
    },
    localRoute ? undefined : { lookup: () => ({ miles: 0, fee: 0 }) },
  );
  if (!bill)
    throw Error("Choose standard extras and add other services separately.");
  bill.lines.pop();
  const standard = bill.lines.slice();
  const sum = () => bill.lines.reduce((n, l) => n + l.cents, 0);
  const tax = (n: number) => Math.round((n * db.rates.taxBps) / 10000);
  for (let i = 0; i < 20; i++) {
    const label = f["item" + i]?.trim(),
      amount = f["cost" + i];
    if (label || amount) {
      if (!label || label.length > 120) throw Error("Name each custom item.");
      bill.lines.push({ label, cents: dollars(amount || "0") });
    }
  }
  const original = sum() + tax(sum());
  for (const l of standard) {
    const key = l.label.startsWith("Delivery")
      ? "freight"
      : l.label === "Cleaning"
        ? "clean"
        : catalog.find((c) => l.label.endsWith(" × " + c.name))?.slug;
    if (key === "freight" && !localRoute)
      l.label = "Delivery · representative review";
    if (key && f[key]) l.cents = dollars(f[key]);
  }
  if (f.discount) {
    const d = dollars(f.discount);
    if (f.kind === "percent" && d > 10000)
      throw Error("Maximum discount is 100%.");
    bill.lines.push({
      label:
        "Discount" + (f.kind === "percent" ? " · " + f.discount + "%" : ""),
      cents: -(f.kind === "percent" ? Math.round((sum() * d) / 10000) : d),
    });
  }
  if (sum() < 0) throw Error("Discount exceeds subtotal.");
  bill.lines.push({ label: "Estimated tax", cents: tax(sum()) });
  if (f.package)
    bill.lines.push({
      label: "Negotiated package adjustment",
      cents: dollars(f.package) - sum(),
    });
  bill.amount = sum();
  const pct = z.coerce
    .number()
    .int()
    .min(0)
    .max(100)
    .parse(f.deposit || 30);
  bill.deadline = z.iso.date().parse(f.deadline || bill.deadline);
  if (bill.deadline > cart.date)
    throw Error("Balance deadline must be on or before the event.");
  bill.due = Math.round((bill.amount * pct) / 100);
  bill.balance = bill.amount - bill.due;
  const expires = instant(add(z.iso.date().parse(f.until), 1), "00:00");
  if (!(expires > now)) throw Error("Choose a current or future expiration.");
  const reason = z.string().trim().min(1).max(300).parse(f.reason);
  const o: Order = {
    id: old?.id || "CO-" + randomUUID().slice(0, 10).toUpperCase(),
    created: old?.created || now,
    cart,
    customer,
    units,
    bill,
    original,
    fields: f,
    expires,
    status: "Draft",
    terms:
      f.terms ||
      "Deposit is non-refundable. Balance payable by the listed deadline.",
    note: f.note || "",
    privateNote: f.privateNote || "",
    review: f.review || undefined,
    reason,
    receipts: [],
    audit: [
      ...(old?.audit || []),
      new Date(now).toISOString() +
        " · Owner · " +
        reason +
        " · original " +
        original +
        "¢ → " +
        bill.amount +
        "¢ · discount " +
        Math.max(0, original - bill.amount) +
        "¢ · " +
        pct +
        "% · " +
        bill.deadline,
    ],
  };
  db.orders = [o, ...db.orders.filter((x) => x.id !== o.id)];
  return o;
}
export function assignment(db: DB, o: Order, now: number, expires?: number) {
  review(db, o);
  const settings = { ...db.settings };
  if (o.fields.lead)
    settings.arrivalLeadMinutes = z.coerce
      .number()
      .int()
      .min(settings.setup)
      .max(720)
      .parse(o.fields.lead);
  if (o.fields.pickup)
    settings.provisionalPickup = z.iso
      .time({ precision: -1 })
      .parse(o.fields.pickup);
  const job = allocate(
    {
      ...db,
      settings,
      units: db.units.filter((u) => o.units.includes(u.id)),
      jobs: db.jobs.filter((j) => j.id !== o.id),
    },
    o.cart,
    now,
    o.id,
    expires,
  );
  if (
    (o.token && o.arrival !== undefined && job.delivery.start !== o.arrival) ||
    job.units.length !== o.units.length ||
    job.units.some((u) => !o.units.includes(u.id))
  )
    throw Error("Check assigned units.");
  return { ...job, name: o.customer.name, zip: o.cart.zip, reviewId: o.review };
}
export function issue(
  db: DB,
  o: Order,
  now: number,
  hold: boolean,
  pending: boolean,
) {
  if (o.status === "Cancelled") throw Error("Cancelled order.");
  if (o.invoice) o.expires = now + 7 * 86400000;
  else {
    if (o.expires <= now) throw Error("Update the expiration before issuing.");
    const expires = Math.min(o.expires, now + db.checkout.minutes * minute);
    const job = assignment(db, o, now, expires);
    db.jobs = db.jobs.filter((j) => j.id !== o.id);
    o.arrival = job.delivery.start;
    if (hold || pending) {
      db.jobs.push(job);
      o.held = expires;
    } else delete o.held;
    o.status = pending ? "Deposit pending" : "Quote created";
  }
  o.token = randomUUID();
}
export function collect(db: DB, o: Order, now: number, offline?: string) {
  if (
    o.status === "Cancelled" ||
    (!o.invoice && (!o.token || o.expires <= now))
  )
    throw Error("Inactive offer.");
  const cents = offline ? dollars(offline) : payable(o, now);
  if (
    cents > remaining(o) ||
    (!cents && o.invoice) ||
    (!o.invoice && cents < payable(o, now))
  )
    throw Error("Check payment against the amount due and open balance.");
  let b = db.bookings.find((x) => x.id === o.id);
  if (!o.invoice) {
    if (b) throw Error("Already reserved.");
    const expires = now + minute;
    const job = assignment(db, o, now, expires);
    db.jobs = [...db.jobs.filter((j) => j.id !== o.id), job];
    b = {
      id: o.id,
      created: now,
      nonce: randomUUID(),
      token: randomUUID(),
      customer: o.customer,
      cart: o.cart,
      bill: o.bill,
      assignment: job,
      expires,
      mode: "instant",
      status: "Payment due",
      payment: "Unpaid",
      attempts: 0,
      paid: 0,
    };
    db.bookings.push(b);
    simulate(db, b, now, true, false);
    b.paid = 0;
    sync(db, now);
  }
  if (!b || b.status !== "Confirmed") throw Error("Inactive reservation.");
  b.paid += cents;
  b.payment =
    b.paid === b.bill.amount ? "Paid" : b.paid ? "Deposit paid" : "Unpaid";
  o.receipts.push({
    at: now,
    cents,
    method: offline ? "Offline · owner" : "Simulated checkout",
  });
  mail(db, o, "Payment recorded", now);
}
