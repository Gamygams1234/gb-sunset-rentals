import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { DB } from "./data";
import { add, localDate } from "../rentals/time";
import {
  collect,
  mail,
  draft,
  issue,
  paid,
  remaining,
  type Order,
} from "../sales/service";

export const stages = ["New", "Contacted", "Follow up", "Closed"] as const;
export const follow = z.object({
  stage: z.enum(stages),
  note: z.string().trim().max(600),
  next: z.union([z.iso.date(), z.literal("")]),
});
export type Desk = {
  inquiries?: { name: string; email: string; message: string; at: number }[];
  sampleLoaded?: boolean;
  followups?: Record<string, z.infer<typeof follow>>;
};
export function directory(db: DB) {
  type Entry = {
    name: string;
    email: string;
    phone: string;
    orders: Order[];
    reviews: DB["reviews"];
    bookings: DB["bookings"];
  };
  const entries = new Map<string, Entry>();
  function person(c: { name: string; email: string; phone?: string }) {
    const key = c.email.toLowerCase();
    if (!entries.has(key))
      entries.set(key, {
        name: c.name,
        email: key,
        phone: c.phone || "",
        orders: [],
        reviews: [],
        bookings: [],
      });
    const p = entries.get(key)!;
    if (c.phone) p.phone = c.phone;
    return p;
  }
  for (const c of db.inquiries ?? []) person(c);
  for (const o of db.orders) person(o.customer).orders.push(o);
  for (const r of db.reviews) person(r).reviews.push(r);
  for (const b of db.bookings) person(b.customer).bookings.push(b);
  return [...entries.values()]
    .map((p) => ({
      ...p,
      customer: p.orders.some((o) => o.invoice),
      follow: db.followups?.[p.email] ?? { stage: "New", note: "", next: "" },
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
export function totals(db: DB) {
  const invoices = db.orders.filter(
    (o) => o.invoice && o.status !== "Cancelled",
  );
  return {
    collected: invoices.reduce((a, o) => a + paid(o), 0),
    open: invoices.reduce((a, o) => a + remaining(o), 0),
    leads: directory(db).filter(
      (p) => !p.customer && p.follow.stage !== "Closed",
    ).length,
  };
}
export function saveFollowup(db: DB, f: FormData) {
  const email = String(f.get("email"));
  if (!directory(db).some((p) => p.email === email))
    throw Error("Contact unavailable.");
  db.followups ??= {};
  db.followups[email] = follow.parse(Object.fromEntries(f));
}
export function loadSamples(db: DB, now: number) {
  if (db.sampleLoaded) throw Error("Samples already loaded.");
  const today = localDate(now);
  const examples = [
    ["Elena Torres", "Riverside", "92505", "Wedding", "SLR-103", 3, 185],
    ["Marcus Chen", "Corona", "92879", "Corporate event", "SLR-105", 10, 245],
    ["Priya Shah", "Redlands", "92373", "Private party", "SLR-102", 16, 90],
    ["Elena Torres", "Riverside", "92505", "Private party", "SLR-101", 24, 120],
    ["Noah Brooks", "Temecula", "92590", "Wedding", "SLR-104", 32, 190],
  ] as const;
  const trial = structuredClone(db);
  for (const [
    i,
    [name, city, zip, event, id, offset, guests],
  ] of examples.entries()) {
    let saved = false;
    for (let n = 0; n < 14 && !saved; n++) {
      const date = add(today, offset + n);
      const copy = structuredClone(trial);
      const email = name.toLowerCase().replace(" ", ".") + "@example.com";
      const o = draft(
        copy,
        {
          name,
          city,
          zip,
          event,
          date,
          email,
          phone: "951-555-010" + (i === 3 ? 0 : i),
          street: 210 + i + " Sample Garden Lane",
          guests: String(guests),
          startTime: "18:00",
          extra: i === 1 ? "Both" : "Generator",
          reason: i === 3 ? "Returning customer" : "Standard event package",
          kind: "percent",
          discount: i === 3 ? "10" : "",
          until: add(today, Math.min(7, offset - 1)),
          note: "Our crew will confirm venue access before delivery.",
        },
        [id],
        now,
      );
      try {
        issue(copy, o, now, false, false);
        if (i < 4) collect(copy, o, now);
        else {
          o.status = "Quote sent";
          mail(copy, o, "Personalized quote", now);
          copy.followups ??= {};
          copy.followups[email] = {
            stage: "Follow up",
            next: add(today, 1),
            note: "Confirm generator access with the venue coordinator.",
          };
        }
      } catch {
        continue;
      }
      Object.assign(trial, copy);
      saved = true;
    }
    if (!saved)
      throw Error(
        "Could not fit the sample rentals. Check staffing and inventory. No changes saved.",
      );
  }
  trial.reviews.push({
    id: "D-" + randomUUID().slice(0, 8),
    token: "",
    name: "Sofia Reed",
    email: "sofia.reed@example.com",
    details:
      "Outdoor fundraiser for 210 guests. Venue needs a delivery estimate.",
    date: add(today, 28),
    zip: "92001",
    miles: 101,
    status: "Pending",
  });
  Object.assign(db, trial, { sampleLoaded: true });
}
