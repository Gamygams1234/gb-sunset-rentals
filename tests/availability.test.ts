import { expect, test } from "vitest";
import { allocate, choices, duration, limits } from "../lib/rentals/engine";
import { seed } from "../lib/rentals/store";
import { defaults, parse, params, total } from "../lib/rentals/request";
import { instant, minute, overlaps, add } from "../lib/rentals/time";
const now = instant("2030-05-01", "09:00"),
  date = "2030-06-03";
const q = { ...defaults(date), two: 1 };
function setup() {
  const db = seed(now);
  delete db.settings.arrivalLeadMinutes; // Exercise configurable fixed windows in the original scenarios.
  db.jobs = [];
  db.blocks = [];
  return db;
}
test("parse and preserve a mixed cart", () => {
  const data = parse(
    Object.fromEntries(new URLSearchParams(params({ ...q, three: 2 }))),
    date,
  );
  expect(data.success && total(data.data)).toBe(3);
  expect(parse({ ...q, two: -1 }, date).success).toBe(false);
  expect(parse({ ...q, end: "2030-01-01" }, date).success).toBe(false);
});
test("half-open ranges and Pacific DST", () => {
  expect(overlaps({ start: 2, end: 6 }, { start: 6, end: 8 })).toBe(false);
  expect(overlaps({ start: 2, end: 6 }, { start: 5, end: 8 })).toBe(true);
  expect(instant("2030-03-10", "02:30")).toBeNaN();
  expect(instant("2030-11-03", "01:30")).toBeNaN();
  expect(instant("2030-03-11", "00:00") - instant("2030-03-10", "00:00")).toBe(
    23 * 60 * minute,
  );
});
test("physical IDs, quantity and independent job limit", () => {
  const db = setup();
  const job = allocate(db, { ...q, two: 2, three: 1 }, now, "one");
  expect(new Set(job.units.map((u) => u.id)).size).toBe(3);
  db.jobs.push(job);
  expect(choices(db, q, now)).toHaveLength(0);
  db.settings.limits.jobs = 1;
  const other = { ...q, two: 0, four: 1 };
  expect(choices(db, other, now)).toHaveLength(0);
  db.settings.limits.jobs = null;
  expect(choices(db, other, now).length).toBeGreaterThan(0);
});
test("active holds consume inventory and capacity until expiry", () => {
  const db = setup();
  db.jobs.push(allocate(db, { ...q, two: 2 }, now, "hold", now + minute));
  expect(() => allocate(db, q, now, "new")).toThrow();
  expect(choices(db, q, now + minute)[0].counts.two).toBe(2);
});
test("inactive, maintenance and all blackout levels", () => {
  const db = setup();
  db.units[0].active = false;
  db.units[1].maintenance = true;
  expect(choices(db, q, now)).toHaveLength(0);
  db.units[0].active = true;
  const block = {
    start: instant(date, "12:00"),
    end: instant(date, "13:00"),
    reason: "private",
  };
  for (const scope of [{ unit: db.units[0].id }, { category: "two" }, {}]) {
    db.blocks = [{ ...block, ...scope }];
    expect(choices(db, q, now)).toHaveLength(0);
  }
  db.blocks = [];
  expect(choices(db, q, now)[0].counts.two).toBe(1);
});
test("multi-day spans, separate trip limits, cleaning and turnaround", () => {
  const db = setup(),
    end = add(date, 2);
  const multi = { ...q, end, two: 2 };
  db.settings.overrides[add(date, 1)] = { deliveries: 0, pickups: 0 };
  db.settings.overrides[end] = { pickups: 1 };
  expect(choices(db, multi, now)).toHaveLength(0);
  db.settings.overrides[end] = { pickups: 2, deliveries: 0 };
  const job = allocate(db, multi, now, "multi");
  expect(job.units[0].busy.end - job.pickup.end).toBe(90 * minute);
  db.jobs.push(job);
  db.settings.overrides = {};
  expect(choices(db, { ...defaults(add(date, 1)), two: 1 }, now)).toHaveLength(
    0,
  );
  expect(
    choices(db, { ...defaults(add(end, 1)), two: 1 }, now).length,
  ).toBeGreaterThan(0);
});
test("one rental daily unless category explicitly permits reuse after buffers", () => {
  const db = setup();
  db.settings.pickup.unshift("11:00");
  db.settings.delivery.push("14:00");
  const morning = { ...q, two: 2, startTime: "09:00", endTime: "11:00" };
  db.jobs.push(allocate(db, morning, now, "morning"));
  const afternoon = { ...q, startTime: "15:00" };
  expect(choices(db, afternoon, now)).toHaveLength(0);
  db.settings.byCategory.two = { multiple: true, model: "hourly" };
  expect(choices(db, afternoon, now)[0].counts.two).toBe(2);
  db.units[0].turn = 90;
  expect(choices(db, afternoon, now)[0].counts.two).toBe(2);
  db.jobs[0].units[0].busy.end += 60 * minute;
  expect(choices(db, afternoon, now)[0].counts.two).toBe(1);
});
test("duration models and independent windows", () => {
  const db = setup();
  const start = instant(date, "12:00");
  for (const model of [
    "hourly",
    "12-hour",
    "overnight",
    "multi-day",
    "custom",
  ] as const)
    expect(
      duration(
        { multiple: false, min: 60, model },
        { start, end: start + 720 * minute },
      ),
    ).toBe(true);
  expect(
    duration(
      { multiple: false, min: 60, model: "hourly" },
      { start, end: start + 90 * minute },
    ),
  ).toBe(false);
  db.settings.rule.min = 301;
  expect(choices(db, q, now)).toHaveLength(0);
  const long = { ...q, startTime: "06:00", endTime: "23:00" };
  expect(choices(db, long, now)).toHaveLength(0);
  expect(choices(db, { ...long, early: "1", late: "1" }, now)).toHaveLength(4);
});
test.each([
  "crews",
  "employees",
  "vehicles",
  "perCrewOut",
  "perCrewIn",
  "simultaneous",
  "deliveries",
  "pickups",
  "jobs",
] as const)("zero %s closes the relevant operation", (field) => {
  const db = setup();
  db.settings.limits[field] = 0;
  expect(choices(db, q, now)).toHaveLength(0);
});
test("staff and overrides constrain free units", () => {
  const db = setup();
  db.settings.weekly[1] = { employees: 2 };
  expect(limits(db.settings, date).employees).toBe(2);
  expect(choices(db, { ...q, two: 2 }, now)).toHaveLength(0);
  db.settings.overrides[date] = { employees: 4, deliveries: 2 };
  db.jobs.push(allocate(db, { ...q, two: 2 }, now, "a"));
  const other = { ...q, two: 0, three: 1 };
  expect(choices(db, other, now)).toHaveLength(0);
  db.settings.overrides[date].deliveries = 3;
  expect(choices(db, other, now).length).toBeGreaterThan(0);
});
test("notice and business hours", () => {
  const db = setup();
  expect(choices(db, q, instant(date, "07:00"))).toHaveLength(0);
  db.settings.limits.close = "17:00";
  expect(choices(db, q, now)).toHaveLength(0);
});

test("evening arrival, exclusive day and overnight cleaning", () => {
  const db = setup();
  db.settings.arrivalLeadMinutes = 180;
  const party = { ...q, startTime: "18:00", endTime: "23:00", two: 2 };
  const job = allocate(db, party, now, "party");
  expect(job.delivery.start).toBe(instant(date, "15:00"));
  expect(job.pickup.start).toBe(instant(date, "23:00"));
  db.jobs.push(job);
  expect(
    choices(db, { ...q, startTime: "10:00", endTime: "11:00" }, now),
  ).toHaveLength(0);
  expect(choices(db, { ...defaults(add(date, 1)), two: 1 }, now)).toHaveLength(
    1,
  );
  db.settings.arrivalLeadMinutes = 120;
  expect(
    choices(db, { ...party, two: 0, three: 1 }, now)[0].slot.delivery.start,
  ).toBe(instant(date, "16:00"));
});
