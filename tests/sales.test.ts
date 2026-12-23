import { test, expect } from "vitest";
import { draft, issue, collect, sync } from "../lib/sales/service";
import { seed } from "../lib/rentals/store";
import { instant, minute } from "../lib/rentals/time";
import { hold, simulate } from "../lib/rentals/checkout";
import demo from "../lib/rentals/demo.json";
import type { DB } from "../lib/admin/data";
const now = instant("2030-05-01", "10:00");
function fixture(extra = {}) {
  const db = {
    ...seed(now),
    checkout: { minutes: 15, mode: "instant" },
    rates: demo,
    bookings: [],
    orders: [],
    reviews: [],
    outbox: [],
  } as unknown as DB;
  const f = {
    date: "2030-06-03",
    startTime: "18:00",
    name: "Jamie Demo",
    email: "demo@example.com",
    phone: "9515550123",
    street: "123 Demo Lane",
    city: "Riverside",
    zip: "92505",
    reason: "Partner",
    until: "2030-05-20",
    ...extra,
  };
  return { db, f, o: draft(db, f, ["SLR-101"], now) };
}
test("negotiated ledger with fixed terms and immutable invoice", () => {
  const { db, o, f } = fixture({
    two: "800",
    item0: "Staff",
    cost0: "100",
    discount: "10",
    kind: "percent",
    deposit: "20",
  });
  expect(o.bill.amount).toBe(81000);
  issue(db, o, now, true, false);
  collect(db, o, now);
  expect(db.bookings[0].paid).toBe(16200);
  expect(o.invoice).toBeTruthy();
  expect(() => draft(db, f, o.units, now, o)).toThrow();
  expect(() => collect(db, o, now, "649")).toThrow();
  collect(db, o, now, "648");
  expect(db.bookings[0].payment).toBe("Paid");
  expect(o.receipts).toHaveLength(2);
});
test("exact trailer and staff constraints apply again at acceptance", () => {
  const { db, o } = fixture();
  issue(db, o, now, false, false);
  db.units[0].maintenance = true;
  expect(() => collect(db, o, now)).toThrow();
  db.units[0].maintenance = false;
  db.settings.limits.employees = 0;
  expect(() => collect(db, o, now)).toThrow();
});
test("hold releases before quote and expired checkout fails", () => {
  const { db, o } = fixture();
  issue(db, o, now, true, false);
  sync(db, now + 16 * minute);
  expect(db.jobs.some((j) => j.id === o.id)).toBe(false);
  expect(o.token).toBeTruthy();
  sync(db, o.expires);
  expect(o.token).toBeUndefined();
  expect(() => collect(db, o, o.expires)).toThrow();
});
test("101 miles requires matching representative price", () => {
  const { db, o } = fixture({ zip: "92001", review: "R", package: "1000" });
  expect(() => issue(db, o, now, false, false)).toThrow();
  db.reviews.push({
    id: "R",
    email: o.customer.email,
    name: "Demo",
    zip: "92001",
    date: o.cart.date,
    status: "Custom price",
    price: 99900,
    token: "",
    details: "",
  });
  expect(() => issue(db, o, now, false, false)).toThrow();
  db.reviews[0].price = 100000;
  issue(db, o, now, false, false);
  collect(db, o, now);
  expect(db.bookings[0].assignment.reviewId).toBe("R");
});
test("web booking creates a single invoice", () => {
  const { db, f } = fixture();
  const b = hold(
    db,
    { ...f, state: "CA", nonce: crypto.randomUUID(), two: 1 },
    now,
  );
  simulate(db, b, now, true, false);
  sync(db, now);
  sync(db, now);
  expect(db.orders.filter((x) => x.invoice)).toHaveLength(1);
});
