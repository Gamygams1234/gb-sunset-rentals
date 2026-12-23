import type { Desk } from "./desk";
import { sync, type Sales } from "../sales/service";
import { expire } from "../rentals/checkout";
import type { Booking } from "../rentals/checkout";
import demo from "../rentals/demo.json";
import {
  writeFileSync,
  renameSync,
  readFileSync,
  existsSync,
  mkdirSync,
} from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { mockDir, snapshot } from "../rentals/store";
import { initialSite, type Site } from "./site";
import { capacity, type Store } from "../rentals/engine";
import { add, localDate, overlaps } from "../rentals/time";
export type Review = {
  id: string;
  token: string;
  name: string;
  email: string;
  date: string;
  zip: string;
  miles?: number;
  details: string;
  status: "Pending" | "Confirmed" | "Denied" | "Custom price";
  price?: number;
  reply?: string;
};
export type DB = Desk &
  Sales &
  Store & {
    bookings: Booking[];
    checkout: { mode: "instant" | "request"; minutes: number };
    rates: typeof demo;
    revision: number;
    published: Site;
    draft: Site;
    history: Site[];
    reviews: Review[];
    log: string[];
  };
export function readDB(now = Date.now()): DB {
  const db = snapshot(now) as DB;
  db.revision ??= 0;
  db.bookings ??= [];
  db.checkout ??= { mode: "instant", minutes: 15 };
  db.rates ??= structuredClone(demo);
  db.published ??= structuredClone(initialSite);
  db.draft ??= structuredClone(db.published);
  db.history ??= [];
  for (const version of [db.draft, db.published, ...db.history]) {
    delete version.photos.accessible;
    delete version.descriptions.accessible;
  }
  db.log ??= [];
  db.reviews ??= [
    {
      id: "DEMO-101",
      token: "",
      name: "Sample wedding",
      email: "sample@example.com",
      date: add(localDate(now), 14),
      zip: "92001",
      miles: 101,
      details: "Demo request · 160 guests",
      status: "Pending",
    },
  ];
  expire(db, now);
  sync(db, now);
  return db;
}
export function commit(db: DB, action: string) {
  if (readDB().revision !== db.revision)
    throw Error("Data changed. Refresh before saving.");
  sync(db, Date.now());
  db.revision++;
  db.log = [new Date().toISOString() + " " + action, ...db.log].slice(0, 100);
  const file = join(mockDir(), "inventory.json");
  const tmp = file + "." + randomUUID();
  writeFileSync(tmp, JSON.stringify(db, null, 2));
  renameSync(tmp, file);
}
export function warnings(db: Store, now: number) {
  const jobs = db.jobs.filter(
    (j) => (!j.expires || j.expires > now) && j.pickup.end > now,
  );
  return jobs.flatMap((j) => {
    const out: string[] = [];
    if (
      capacity(
        { ...j, key: "" },
        jobs.filter((x) => x !== j),
        db.settings,
        db.units.length,
      ) < j.units.length
    )
      out.push(j.id + " exceeds operating hours or capacity");
    for (const a of j.units) {
      const u = db.units.find((x) => x.id === a.id);
      if (
        !u?.active ||
        u.maintenance ||
        db.blocks.some(
          (b) =>
            (!b.unit || b.unit === a.id) &&
            (!b.category || b.category === u.category) &&
            overlaps(b, a.busy),
        )
      )
        out.push(j.id + " conflicts with " + a.id);
    }
    return out;
  });
}
export function sessionKey(role: string) {
  mkdirSync(mockDir(), { recursive: true });
  const f = join(
    mockDir(),
    role === "owner" ? "owner.session" : "editor.session",
  );
  if (!existsSync(f)) writeFileSync(f, randomUUID(), { flag: "wx" });
  return readFileSync(f, "utf8");
}
export function loopback(host: string) {
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host);
}
export async function role() {
  if (!loopback((await headers()).get("host") || "")) return "";
  const v = (await cookies()).get("sunsetOps")?.value;
  if (!v) return "";
  return v === sessionKey("owner")
    ? "owner"
    : v === sessionKey("editor")
      ? "editor"
      : "";
}
export async function site() {
  const db = readDB();
  return (await cookies()).get("sunsetPreview")?.value === "1" && (await role())
    ? db.draft
    : db.published;
}
