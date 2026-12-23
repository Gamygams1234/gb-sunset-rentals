import { expect, test } from "vitest";
import { delivery, payment, pricing } from "../lib/rentals/pricing";
import { recommend } from "../lib/rentals/recommend";
import demo from "../lib/rentals/demo.json";
import { allocate, choices } from "../lib/rentals/engine";
import { seed } from "../lib/rentals/store";
import { defaults, parse, total } from "../lib/rentals/request";
import { instant, add } from "../lib/rentals/time";
const today = "2030-04-01",
  now = instant(today, "12:00"),
  date = "2030-06-03";
const q = { ...defaults(date), endTime: "", zip: "92505", two: 1 };
test("mileage allowance, trip factor, regional fees and radius", () => {
  expect(delivery(q.zip)?.fee).toBe(0);
  expect(delivery("92301")?.fee).toBe(6000);
  expect(delivery("92301", { ...demo, tripMultiplier: 2 })?.fee).toBe(12000);
  expect(delivery("92301", { ...demo, deliveryMode: "tier" })?.fee).toBe(10000);
  expect(delivery("92301", { ...demo, deliveryMode: "zone" })?.fee).toBe(6500);
  expect(delivery("92505", { ...demo, deliveryMode: "flat" })?.fee).toBe(10000);
  expect(delivery("93001")).toBeNull();
  expect(delivery("11111")).toBeNull();
});
test("standard, percentage, flat, tax and rounding", () => {
  expect(pricing(q, today)?.amount).toBe(95000);
  expect(pricing({ ...q, promo: "SAVE50" }, today)?.amount).toBe(90000);
  expect(
    pricing({ ...q, promo: "SUNSET10" }, today, { ...demo, taxBps: 825 })
      ?.amount,
  ).toBe(92554);
  expect(pricing({ ...q, promo: "FAKE" }, today)?.unknownPromo).toBe(true);
  expect(pricing({ ...q, accessible: 1 }, today)).toBeNull();
});
test("days, weekend, holiday and add-ons", () => {
  expect(
    pricing({ ...q, end: add(date, 1), extra: "Both" }, today)?.amount,
  ).toBe(95000 + 57000 + 32500);
  expect(
    pricing({ ...q, date: "2030-06-01", end: "2030-06-01" }, today)?.amount,
  ).toBe(99750);
  expect(
    pricing({ ...q, date: "2030-12-25", end: "2030-12-25" }, today)?.amount,
  ).toBe(104500);
});
test("deposit and date boundary", () => {
  expect(payment(10005, date, today)).toEqual({
    due: 3002,
    balance: 7003,
    deadline: "2030-05-27",
  });
  expect(payment(10005, date, "2030-05-27").balance).toBe(0);
  expect(payment(10005, date, "2030-05-28", false).due).toBe(3002);
});
test("all-night event requires no customer end time and honors next-day workload", () => {
  const db = seed(now),
    party = { ...q, startTime: "18:00" };
  expect(parse({ ...party, endTime: "17:00" }, today).data?.endTime).toBe("");
  const job = allocate(db, party, now, "night");
  expect(job.delivery.start).toBe(instant(date, "15:00"));
  expect(job.pickup.start).toBe(instant(add(date, 1), "07:00"));
  db.settings.overrides[add(date, 1)] = { pickups: 0 };
  expect(choices(db, party, now)).toHaveLength(0);
});
test("multi-unit suggestions obey daily capacity and replace previous quantities", () => {
  const db = seed(now),
    large = { ...q, guests: 400 };
  const match = recommend(db, large, now).options[0];
  expect(total(match.cart)).toBe(2);
  expect(match.capacity).toBeGreaterThanOrEqual(440);
  db.settings.limits.deliveries = 1;
  expect(recommend(db, large, now).options).toHaveLength(0);
});
test("site, access and event type change recommendations", () => {
  const db = seed(now);
  expect(recommend(db, { ...q, access: "Yes" }, now).options).toHaveLength(0);
  expect(
    recommend(db, { ...q, space: "Under 17 ft" }, now).options,
  ).toHaveLength(0);
  expect(recommend(db, { ...q, guests: 140 }, now).options[0].cart.three).toBe(
    1,
  );
  expect(
    recommend(db, { ...q, event: "Corporate event", guests: 140 }, now)
      .options[0].cart.two,
  ).toBe(1);
});
test("trusted duration rates and custom delivery do not infer hours from an unknown end", () => {
  const config = {
    ...demo,
    durationRates: { two: { hourly: 10000, packages: { 300: 45000 } } },
  };
  expect(pricing(q, today, config)?.amount).toBe(95000);
  expect(pricing({ ...q, endTime: "17:00" }, today, config)?.amount).toBe(
    45000,
  );
  expect(pricing({ ...q, endTime: "13:30" }, today, config)?.amount).toBe(
    15000,
  );
  expect(
    delivery("92505", {
      ...demo,
      deliveryMode: "custom",
      customDelivery: (miles) => miles * 10,
    })?.fee,
  ).toBe(120);
});
