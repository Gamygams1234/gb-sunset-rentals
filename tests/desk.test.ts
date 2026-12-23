import { test, expect } from "vitest";
import {
  directory,
  loadSamples,
  saveFollowup,
  totals,
} from "../lib/admin/desk";
import { seed } from "../lib/rentals/store";
import type { DB } from "../lib/admin/data";
import demo from "../lib/rentals/demo.json";
import { instant } from "../lib/rentals/time";
const now = instant("2031-05-01", "11:00");
function fixture() {
  return {
    ...seed(now),
    rates: structuredClone(demo),
    reviews: [],
    bookings: [],
    orders: [],
    outbox: [],
    checkout: { mode: "instant", minutes: 15 },
  } as unknown as DB;
}
test("demo records reconcile, merge repeat clients and cannot load twice", () => {
  const db = fixture();
  loadSamples(db, now);
  expect(db.bookings).toHaveLength(4);
  expect(totals(db).leads).toBe(2);
  expect(totals(db).open + totals(db).collected).toBe(
    db.bookings.reduce((n, b) => n + b.bill.amount, 0),
  );
  expect(
    directory(db).find((c) => c.name === "Elena Torres")?.orders,
  ).toHaveLength(2);
  expect(() => loadSamples(db, now)).toThrow();
});
test("sample failure preserves preexisting schedule", () => {
  const db = fixture();
  db.units[4].maintenance = true;
  const before = structuredClone(db);
  expect(() => loadSamples(db, now)).toThrow();
  expect(db).toEqual(before);
});
test("follow-ups attach to a known email and closed leads leave the queue", () => {
  const db = fixture();
  db.inquiries = ["Sample@example.com", "sample@example.com"].map((email) => ({
    email,
    name: "Sam",
    message: "Wedding",
    at: now,
  }));
  expect(directory(db)).toHaveLength(1);
  const f = new FormData();
  f.set("stage", "Closed");
  f.set("next", "");
  f.set("note", "Called");
  expect(() => saveFollowup(db, f)).toThrow();
  f.set("email", "sample@example.com");
  saveFollowup(db, f);
  expect(totals(db).leads).toBe(0);
});
