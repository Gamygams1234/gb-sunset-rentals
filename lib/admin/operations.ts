import { adminBooking } from "../rentals/checkout";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { catalog } from "../business";
import { add, instant, localDate } from "../rentals/time";
import { allocate, type Limits } from "../rentals/engine";
import { parse, type RequestData } from "../rentals/request";
import { delivery } from "../rentals/pricing";
import type { DB } from "./data";
export const fields: Record<keyof Omit<Limits, "open" | "close">, string> = {
  jobs: "Jobs per day",
  employees: "Employees",
  crews: "Delivery crews",
  crewSize: "People per crew",
  vehicles: "Tow vehicles",
  deliveries: "Trailers delivered",
  pickups: "Trailers picked up",
  perCrewOut: "Deliveries per crew",
  perCrewIn: "Pickups per crew",
  simultaneous: "Simultaneous trips",
};
export function change(db: DB, f: FormData, now: number) {
  const get = (k: string) => String(f.get(k) ?? "").trim();
  const required = (k: string) => z.string().min(1).max(500).parse(get(k));
  const num = (k: string, min = 0, max = 9999) =>
    z.coerce.number().int().min(min).max(max).parse(required(k));
  const date = (k: string) => z.iso.date().parse(get(k));
  const time = (k: string) => z.iso.time({ precision: -1 }).parse(get(k));
  const op = get("op"),
    id = get("id"),
    s = db.settings;
  if (op === "checkoutSettings") {
    db.checkout = {
      mode: z.enum(["instant", "request"]).parse(get("mode")),
      minutes: num("minutes", 1, 1440),
    };
  } else if (op === "reservation") {
    adminBooking(db, id, get("decision"), now);
  } else if (op === "capacity") {
    const mode = z.enum(["base", "weekday", "date"]).parse(get("mode"));
    const key = mode === "weekday" ? num("weekday", 0, 6) : 0;
    if (get("remove")) {
      if (mode === "date") delete s.overrides[date("date")];
      else if (mode === "weekday") delete s.weekly[key];
      else throw Error("Defaults cannot be removed.");
      return;
    }
    const next: Partial<Limits> = {};
    for (const k of Object.keys(fields) as (keyof typeof fields)[]) {
      if (!get(k) && mode !== "base") continue;
      if (k === "jobs") next.jobs = get(k) === "unlimited" ? null : num(k);
      else next[k] = num(k, k === "crewSize" ? 1 : 0);
    }
    if (get("open") || get("close") || mode === "base") {
      next.open = time("open");
      next.close = get("close") === "24:00" ? "24:00" : time("close");
      if (next.close <= next.open)
        throw Error("Closing time must follow opening.");
    }
    if (mode === "date") s.overrides[date("date")] = next;
    else if (mode === "weekday") s.weekly[key] = next;
    else Object.assign(s.limits, next);
  } else if (op === "rates") {
    const cents = (k: string) =>
      Math.round(
        Number(
          z
            .string()
            .regex(/^\d{1,6}(\.\d{1,2})?$/)
            .parse(required(k)),
        ) * 100,
      );
    db.rates.deliveryMode = z
      .enum(["flat", "mileage", "tier", "zone"])
      .parse(get("formula"));
    db.rates.tripMultiplier = num("legs", 1, 8);
    for (const key of [
      "base",
      "perMile",
      "flat",
      "attendant",
      "generator",
      "cleaning",
    ] as const)
      db.rates[key] = cents(key);
    db.rates.zones.forEach((row, i) => (row.fee = cents("zone" + i)));
    db.rates.tiers.forEach((row, i) => (row.fee = cents("tier" + i)));
  } else if (op === "timing") {
    s.notice = num("notice", 0, 525600);
    s.setup = num("setup", 1, 720);
    s.collection = num("collection", 1, 720);
    s.arrivalLeadMinutes = num("arrival", s.setup, 720);
    s.provisionalPickup = time("pickup");
  } else if (op === "unit") {
    const uid = z
      .string()
      .regex(/^[A-Za-z0-9-]{1,32}$/)
      .parse(required("unit"));
    const old = db.units.find((u) => u.id === uid);
    if (old && !id) throw Error("This ID already exists.");
    if (id && (!old || uid !== id)) throw Error("Unit not found.");
    const category = required("category");
    if (!catalog.some((c) => c.slug === category))
      throw Error("Unknown category.");
    if (
      old &&
      old.category !== category &&
      db.jobs.some((j) => j.units.some((a) => a.id === uid))
    )
      throw Error(
        "Keep the category of an assigned unit. Add a new ID instead.",
      );
    const unit = {
      id: uid,
      category,
      active: f.has("active"),
      maintenance: f.has("maintenance"),
      clean: num("clean"),
      turn: num("turn"),
      notes: get("notes").slice(0, 500),
    };
    if (old) Object.assign(old, unit);
    else db.units.push(unit);
  } else if (op === "block") {
    const index = id ? num("id", 0, db.blocks.length - 1) : -1;
    const series = db.blocks[index]?.series;
    if (index >= 0)
      db.blocks = db.blocks.filter((b, i) =>
        series ? b.series !== series : i !== index,
      );
    if (get("remove")) return;
    const scope = get("scope"),
      reason = required("reason");
    if (
      scope &&
      !db.units.some((u) => "unit:" + u.id === scope) &&
      !catalog.some((c) => "type:" + c.slug === scope)
    )
      throw Error("Unknown scope.");
    const repeat = num("weeks", 1, 52),
      group = randomUUID();
    for (let i = 0; i < repeat; i++) {
      const start = instant(add(date("date"), i * 7), time("from"));
      const end = instant(add(date("end"), i * 7), time("to"));
      if (!(end > start))
        throw Error(
          "Choose a later end. For full days use midnight on the following day.",
        );
      db.blocks.push({
        start,
        end,
        reason,
        series: group,
        unit: scope.startsWith("unit:") ? scope.slice(5) : undefined,
        category: scope.startsWith("type:") ? scope.slice(5) : undefined,
      });
    }
  } else if (op === "decision") {
    const r = db.reviews.find((r) => r.id === id);
    if (!r) throw Error("Request not found.");
    if (db.jobs.some((j) => j.reviewId === id))
      throw Error("This approval is already attached to a reservation.");
    r.status = z
      .enum(["Confirmed", "Denied", "Custom price"])
      .parse(get("decision"));
    r.reply = required("reply");
    r.price =
      r.status === "Custom price"
        ? Math.round(
            Number(
              z
                .string()
                .regex(/^\d{1,7}(\.\d{1,2})?$/)
                .parse(required("price")),
            ) * 100,
          )
        : undefined;
    if (r.price === 0) throw Error("Enter a positive custom price.");
  } else if (op === "job") {
    if (db.orders?.some((o) => o.id === id))
      throw Error("Manage this order through Custom orders or Invoices.");
    if (db.bookings?.some((b) => b.id === id))
      throw Error("Manage online bookings through the checkout panel.");
    const old = db.jobs.find((j) => j.id === id);
    if (id && !old) throw Error("Reservation not found.");
    db.jobs = db.jobs.filter((j) => j.id !== id);
    if (get("remove") && old) return;
    const zip = z
      .string()
      .regex(/^\d{5}$/)
      .parse(get("zip"));
    const approval = db.reviews.find(
      (r) =>
        r.id === get("approval") &&
        r.zip === zip &&
        r.date === get("date") &&
        ["Confirmed", "Custom price"].includes(r.status),
    );
    if (
      !delivery(zip) &&
      (!approval || db.jobs.some((j) => j.reviewId === approval.id))
    )
      throw Error(
        "A matching, unused representative approval is required for this ZIP and date.",
      );
    const q = parse(
      {
        date: date("date"),
        end: date("end"),
        startTime: time("startTime"),
        zip,
      },
      localDate(now),
    );
    if (!q.success) throw Error("Check the rental dates.");
    const cart = q.data as RequestData;
    const chosen = db.units.filter((u) => f.getAll("units").includes(u.id));
    if (!chosen.length) throw Error("Select at least one physical trailer.");
    for (const u of chosen) cart[u.category] = Number(cart[u.category]) + 1;
    const job = allocate(
      { ...db, units: chosen },
      cart,
      now,
      id || "R-" + randomUUID().slice(0, 8),
    );
    db.jobs.push({
      ...job,
      name: required("name"),
      zip,
      reviewId: approval?.id,
    });
  } else throw Error("Unknown action.");
}
