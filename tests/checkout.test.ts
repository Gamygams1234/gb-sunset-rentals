import { test, expect } from "vitest";
import { randomUUID } from "node:crypto";
import {
  hold,
  simulate,
  adminBooking,
  expire,
  release,
} from "../lib/rentals/checkout";
import { seed } from "../lib/rentals/store";
import { choices } from "../lib/rentals/engine";
import { instant, minute } from "../lib/rentals/time";
import { catalog } from "../lib/business";
import demo from "../lib/rentals/demo.json";
import type { DB } from "../lib/admin/data";
const now = instant("2030-05-01", "10:00");
function setup() {
  return {
    ...seed(now),
    bookings: [],
    rates: structuredClone(demo),
    checkout: { minutes: 15, mode: "instant" },
  } as unknown as DB;
}
function input() {
  return {
    nonce: randomUUID(),
    name: "Sample Customer",
    phone: "951-555-0100",
    email: "test@example.com",
    street: "123 Demo Street",
    city: "Riverside",
    state: "CA",
    zip: "92505",
    date: "2030-06-03",
    two: 2,
    three: 1,
    amount: 1,
    due: 1,
  };
}
test("only 2, 3 and 4 stall categories can be selected", () => {
  expect(catalog.map((c) => c.slug)).toEqual(["two", "three", "four"]);
  expect(() => hold(setup(), { ...input(), accessible: 1 }, now)).toThrow();
});
test("multiple units held once and payment retries cannot double-book", () => {
  const db = setup(),
    data = input(),
    b = hold(db, data, now);
  expect(b.assignment.units).toHaveLength(3);
  expect(b.bill.amount).toBe(315000);
  expect(b.bill.due).toBe(94500);
  expect(choices(db, b.cart, now)).toHaveLength(0);
  expect(() => hold(db, data, now)).toThrow(/already/);
  expect(() => simulate(db, b, now, false, false)).toThrow();
  simulate(db, b, now, true, true);
  expect(b.payment).toBe("Failed");
  simulate(db, b, now, true, false);
  simulate(db, b, now, true, false);
  expect(b.attempts).toBe(2);
  expect(b.paid).toBe(94500);
  expect(db.jobs.filter((j) => j.id === b.id)).toHaveLength(1);
  expect(db.jobs.find((j) => j.id === b.id)?.expires).toBeUndefined();
});
test("expiry and abandonment free stock and capacity", () => {
  const db = setup(),
    b = hold(db, input(), now);
  expire(db, now + 15 * minute);
  expect(b.status).toBe("Expired");
  expect(() => simulate(db, b, now + 16 * minute, true, false)).toThrow();
  const next = hold(db, input(), now + 16 * minute);
  release(db, next, "Released");
  expect(choices(db, b.cart, now + 17 * minute)).toHaveLength(1);
});
test("request approval, decline and cancellation", () => {
  const db = setup();
  db.checkout.mode = "request";
  const first = hold(db, input(), now);
  expect(() => simulate(db, first, now, true, false)).toThrow();
  adminBooking(db, first.id, "decline", now);
  const second = hold(db, input(), now);
  adminBooking(db, second.id, "approve", now);
  simulate(db, second, now, true, false);
  adminBooking(db, second.id, "cancel", now);
  expect(second.paid).toBe(94500);
  expect(choices(db, first.cart, now)).toHaveLength(1);
});
test("last-minute booking uses full payment", () => {
  const db = setup(),
    b = hold(db, { ...input(), date: "2030-05-03" }, now);
  simulate(db, b, now, true, false);
  expect(b.payment).toBe("Paid");
  expect(b.paid).toBe(b.bill.amount);
});
test("address, referral and unsupported requests cannot bypass review", () => {
  for (const extra of [
    { street: "" },
    { zip: "92001" },
    { zip: "11111" },
    { access: "Yes" },
    { extra: "Other" },
    { promo: "INVALID" },
  ])
    expect(() => hold(setup(), { ...input(), ...extra }, now)).toThrow();
});
test("payment rechecks staffing, maintenance and price snapshot", () => {
  const db = setup(),
    b = hold(db, { ...input(), extra: "Generator" }, now);
  db.settings.limits.employees = 0;
  expect(() => simulate(db, b, now, true, false)).toThrow();
  db.settings.limits.employees = 6;
  db.units[0].maintenance = true;
  expect(() => simulate(db, b, now, true, false)).toThrow();
  db.units[0].maintenance = false;
  db.rates.generator++;
  expect(() => simulate(db, b, now, true, false)).toThrow(/Pricing changed/);
  expect(b.paid).toBe(0);
});

test("delivery city matches ZIP before holding and again before payment", () => {
  const db = setup();
  expect(() => hold(db, { ...input(), city: "Irwindale" }, now)).toThrow(
    /delivery city/,
  );
  const b = hold(db, { ...input(), city: "  irWINDale ", zip: "91706" }, now);
  expect(
    b.bill.lines.find((l) => l.label.startsWith("Delivery"))?.cents,
  ).toBeGreaterThan(0);
  b.customer.city = "Riverside";
  expect(() => simulate(db, b, now, true, false)).toThrow(/delivery city/);
});
