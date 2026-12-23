import { test, expect } from "vitest";
import { change } from "../lib/admin/operations";
import type { DB } from "../lib/admin/data";
import { contrast } from "../lib/admin/site";
import { seed } from "../lib/rentals/store";
import { choices, allocate } from "../lib/rentals/engine";
import { defaults } from "../lib/rentals/request";
import { delivery } from "../lib/rentals/pricing";
import demo from "../lib/rentals/demo.json";
import { instant, add } from "../lib/rentals/time";
const now = instant("2030-01-01", "11:00"),
  date = "2030-02-04";
const base = { ...defaults(date), two: 1, endTime: "" };
function setup() {
  const db = seed(now) as DB;
  db.reviews = [
    {
      id: "x",
      name: "Test",
      token: "",
      date,
      zip: "92001",
      status: "Pending",
      details: "",
      email: "a@example.com",
    },
  ];
  return db;
}
function apply(db: DB, values: Record<string, string>) {
  const f = new FormData();
  for (const [key, value] of Object.entries(values)) f.set(key, value);
  change(db, f, now);
}
test("100 miles stays standard and fractions above require review even under higher config", () => {
  expect(delivery("92000")?.miles).toBe(100);
  expect(delivery("92001")).toBeNull();
  expect(
    delivery(
      "92505",
      { ...demo, maxMiles: 300 },
      { lookup: () => ({ miles: 100.01, fee: 0 }) },
    ),
  ).toBeNull();
});
test("denial prevents assignment and approval never overrides capacity", () => {
  const db = setup();
  const job = {
    op: "job",
    name: "Example",
    zip: "92001",
    date,
    end: date,
    startTime: "12:00",
    units: "SLR-101",
    approval: "x",
  };
  const decision = {
    op: "decision",
    id: "x",
    reply: "Test",
    decision: "Denied",
  };
  apply(db, decision);
  expect(() => apply(db, job)).toThrow(/approval/);
  apply(db, { ...decision, decision: "Confirmed" });
  db.settings.overrides[date] = { jobs: 0 };
  expect(() => apply(db, job)).toThrow(/available/);
  delete db.settings.overrides[date];
  apply(db, job);
  expect(db.jobs.at(-1)?.reviewId).toBe("x");
  expect(() => apply(db, job)).toThrow(/approval/);
});
test("weekly restrictions, scoped maintenance and removal", () => {
  const db = setup();
  apply(db, {
    op: "block",
    scope: "unit:SLR-101",
    reason: "Maintenance",
    weeks: "3",
    date,
    end: add(date, 1),
    from: "00:00",
    to: "00:00",
  });
  for (const n of [0, 7, 14])
    expect(
      choices(db, { ...base, date: add(date, n), end: add(date, n) }, now)[0]
        .counts.two,
    ).toBe(1);
  apply(db, { op: "block", id: "3", remove: "yes" });
  expect(choices(db, base, now)[0].counts.two).toBe(2);
});
test("reducing crews below existing simultaneous assignments stops new work on the affected day", () => {
  const db = setup();
  db.jobs.push(allocate(db, { ...base, two: 2 }, now, "abc"));
  apply(db, { op: "capacity", mode: "date", date, crews: "1" });
  expect(
    choices(db, { ...base, two: 0, three: 1, startTime: "18:00" }, now),
  ).toHaveLength(0);
  expect(db.jobs.at(-1)?.units).toHaveLength(2);
});
test("unlimited jobs still respect delivery limits", () => {
  const db = setup();
  apply(db, {
    op: "capacity",
    mode: "weekday",
    weekday: "1",
    jobs: "unlimited",
    deliveries: "1",
  });
  expect(db.settings.weekly[1].jobs).toBeNull();
  expect(choices(db, { ...base, two: 2 }, now)).toHaveLength(0);
});
test("brand contrast guards dark labels", () => {
  expect(contrast("#ff722e")).toBeGreaterThan(4.5);
  expect(contrast("#101010")).toBeLessThan(4.5);
});
