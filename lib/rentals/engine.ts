import { catalog } from "../business";
import {
  add,
  calendarSpan,
  instant,
  local,
  localDate,
  minute,
  overlaps,
  type Interval,
} from "./time";
import { quantity, total, type RequestData } from "./request";

export type Unit = {
  id: string;
  category: string;
  active: boolean;
  maintenance: boolean;
  clean: number;
  turn: number;
  notes?: string;
};
export type Rule = {
  multiple: boolean;
  min: number;
  max?: number;
  model:
    "custom" | "hourly" | "12-hour" | "full-day" | "overnight" | "multi-day";
};
export type Limits = {
  jobs: number | null;
  deliveries: number;
  pickups: number;
  employees: number;
  crewSize: number;
  crews: number;
  vehicles: number;
  perCrewOut: number;
  perCrewIn: number;
  simultaneous: number;
  open: string;
  close: string;
};
export type Settings = {
  arrivalLeadMinutes?: number;
  provisionalPickup?: string;
  rule: Rule;
  byCategory: Record<string, Partial<Rule>>;
  notice: number;
  setup: number;
  collection: number;
  delivery: string[];
  pickup: string[];
  limits: Limits;
  weekly: Record<number, Partial<Limits>>;
  overrides: Record<string, Partial<Limits>>;
};
export type Block = Interval & {
  unit?: string;
  category?: string;
  reason: string;
  series?: string;
};
export type Job = {
  name?: string;
  zip?: string;
  reviewId?: string;
  event: Interval;
  id: string;
  delivery: Interval;
  pickup: Interval;
  units: { id: string; busy: Interval }[];
  expires?: number;
};
export type Store = {
  units: Unit[];
  jobs: Job[];
  blocks: Block[];
  settings: Settings;
};
export type Slot = { delivery: Interval; pickup: Interval; key: string };
export function duration(rule: Rule, event: Interval) {
  const minutes = (event.end - event.start) / minute;
  if (!(minutes >= rule.min && minutes <= (rule.max ?? Infinity))) return false;
  switch (rule.model) {
    case "12-hour":
      return minutes === 720;
    case "hourly":
      return minutes % 60 === 0;
    case "overnight":
      return add(localDate(event.start), 1) === localDate(event.end);
    case "multi-day":
      return localDate(event.end) > localDate(event.start);
    case "full-day":
      return localDate(event.start) === localDate(event.end - 1);
    default:
      return true;
  }
}
export function limits(s: Settings, date: string) {
  return {
    ...s.limits,
    ...s.weekly[new Date(date).getUTCDay()],
    ...s.overrides[date],
  };
}
function slots(q: RequestData, s: Settings, now: number) {
  const event = {
    start: instant(q.date, q.startTime),
    end: q.endTime
      ? instant(q.end, q.endTime)
      : instant(add(q.end, 1), "00:00"),
  };
  const options: Slot[] = [];
  {
    const before = Number(q.early),
      after = q.endTime ? Number(q.late) : 1;
    const auto = s.arrivalLeadMinutes !== undefined;
    if (!Number.isFinite(event.start) || !Number.isFinite(event.end))
      return { options, event };
    const arrival = event.start - (s.arrivalLeadMinutes ?? 0) * minute;
    if (auto && localDate(arrival) !== q.date) return { options, event };
    for (const d of auto ? [local(arrival).slice(11)] : s.delivery)
      for (const p of auto
        ? [q.endTime || s.provisionalPickup || "07:00"]
        : s.pickup) {
        const start = instant(add(q.date, -before), d),
          pick = instant(add(q.end, after), p);
        const delivery = { start, end: start + s.setup * minute },
          pickup = { start: pick, end: pick + s.collection * minute };
        if (
          start >= now + s.notice * minute &&
          delivery.end <= event.start &&
          pick >= event.end
        ) {
          const key = [
            d.replace(":", ""),
            p.replace(":", ""),
            before,
            after,
          ].join("-");
          if (!q.window || key === q.window)
            options.push({ delivery, pickup, key });
        }
      }
  }
  return { options, event };
}
// Count jobs once on dispatch day. Each unit requires a crew and tow vehicle per movement.
export function capacity(
  slot: Slot,
  jobs: Job[],
  s: Settings,
  ceiling: number,
  only?: "delivery" | "pickup",
) {
  let remaining = ceiling;
  for (const kind of ["delivery", "pickup"] as const) {
    if (only && kind !== only) continue;
    const trip = slot[kind],
      date = localDate(trip.start),
      l = limits(s, date);
    if (!(
      trip.start >= instant(date, l.open) &&
      trip.end <=
        (l.close === "24:00"
          ? instant(add(date, 1), "00:00")
          : instant(date, l.close))
    ))
      return 0;
    const crews = Math.min(
      l.crews,
      Math.floor(l.employees / l.crewSize),
      l.vehicles,
    );
    const same = jobs.filter((j) => localDate(j[kind].start) === date);
    if (kind === "delivery" && l.jobs !== null && same.length >= l.jobs)
      return 0;
    const daily =
      kind === "delivery"
        ? Math.min(l.deliveries, crews * l.perCrewOut)
        : Math.min(l.pickups, crews * l.perCrewIn);
    remaining = Math.min(
      remaining,
      daily - same.reduce((a, j) => a + j.units.length, 0),
    );
    const active = jobs.flatMap((j) =>
      [j.delivery, j.pickup]
        .filter((x) => overlaps(x, trip))
        .map((x) => ({ ...x, count: j.units.length })),
    );
    for (const t of [
      trip.start,
      ...active.map((x) => Math.max(x.start, trip.start)),
    ]) {
      const busy = active.reduce(
        (n, x) => n + (x.start <= t && x.end > t ? x.count : 0),
        0,
      );
      remaining = Math.min(remaining, crews - busy, l.simultaneous - busy);
    }
  }
  return Math.max(0, remaining);
}
export function evaluate(store: Store, q: RequestData, now: number) {
  const { settings: s } = store;
  const jobs = store.jobs.filter(
    (j) => j.expires === undefined || j.expires > now,
  );
  const { options, event } = slots(q, s, now);
  // A prior commitment can exceed a reduced limit even outside the requested hour.
  const overloaded = new Set<string>();
  const scheduledDays = new Set(
    options.flatMap((o) => [
      localDate(o.delivery.start),
      localDate(o.pickup.start),
    ]),
  );
  for (const j of jobs) {
    for (const kind of ["delivery", "pickup"] as const) {
      const date = localDate(j[kind].start);
      if (!scheduledDays.has(date) || overloaded.has(date)) continue;
      const others = jobs.filter((x) => x !== j);
      if (
        capacity({ ...j, key: "" }, others, s, store.units.length, kind) <
        j.units.length
      )
        overloaded.add(date);
    }
  }
  return options.map((slot) => {
    const room =
      overloaded.has(localDate(slot.delivery.start)) ||
      overloaded.has(localDate(slot.pickup.start))
        ? 0
        : capacity(slot, jobs, s, store.units.length);
    const available = store.units.flatMap((u) => {
      if (!room || !u.active || u.maintenance) return [];
      const rule = { ...s.rule, ...s.byCategory[u.category] };
      if (!duration(rule, event)) return [];
      const busy = {
        start: slot.delivery.start,
        end: slot.pickup.end + (u.clean + u.turn) * minute,
      };
      if (
        store.blocks.some(
          (b) =>
            (!b.unit || b.unit === u.id) &&
            (!b.category || b.category === u.category) &&
            overlaps(b, busy),
        )
      )
        return [];
      if (
        jobs.some((j) =>
          j.units.some(
            (a) =>
              a.id === u.id &&
              (overlaps(busy, a.busy) ||
                (!rule.multiple && overlaps(calendarSpan(event), j.event))),
          ),
        )
      )
        return [];
      return [{ id: u.id, category: u.category, busy }];
    });
    const counts = Object.fromEntries(
      catalog.map((c) => [
        c.slug,
        Math.min(room, available.filter((u) => u.category === c.slug).length),
      ]),
    );
    const size = total(q);
    const fits =
      size <= room &&
      catalog.every((c) => quantity(q, c.slug) <= counts[c.slug]);
    const amount = Math.min(
      room,
      q.category ? counts[q.category] : available.length,
    );
    return {
      slot,
      room: Math.min(room, available.length),
      available,
      counts,
      fits,
      amount,
    };
  });
}
export function choices(store: Store, q: RequestData, now: number) {
  return evaluate(store, q, now)
    .filter((x) => x.fits && (total(q) || x.amount))
    .sort((a, b) => b.amount - a.amount);
}
export function allocate(
  store: Store,
  q: RequestData,
  now: number,
  id: string,
  expires?: number,
): Job {
  if (
    !total(q) ||
    store.jobs.some((j) => j.id === id) ||
    (expires !== undefined && expires <= now)
  )
    throw Error("Invalid allocation");
  const option = choices(store, q, now)[0];
  if (!option) throw Error("Selection no longer available");
  const units = catalog.flatMap((c) =>
    option.available
      .filter((u) => u.category === c.slug)
      .slice(0, quantity(q, c.slug))
      .map(({ id, busy }) => ({ id, busy })),
  );
  return {
    id,
    event: {
      start: instant(q.date, q.startTime),
      end: q.endTime
        ? instant(q.end, q.endTime)
        : instant(add(q.end, 1), "00:00"),
    },
    delivery: option.slot.delivery,
    pickup: option.slot.pickup,
    units,
    expires,
  };
}
